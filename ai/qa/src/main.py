import os
# 设置OpenMP环境变量，避免运行时冲突
os.environ['KMP_DUPLICATE_LIB_OK'] = 'TRUE'

from fastapi import FastAPI, Request, HTTPException, UploadFile, File, Form
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware  # 导入CORS中间件
from pydantic import BaseModel
from typing import Optional, List, Dict, Union
import uvicorn
from .modules.question_classifier import QuestionClassifier
from .modules.semantic_matcher import SemanticMatcher
from .modules.database import QADatabase
from .modules.llm_api import DeepSeekAPI
from .modules.soil_predictor import SoilPredictor
from .modules.pest_detector import PestDetector  # 导入病虫害检测器
import signal
import sys
from pathlib import Path
import time
import base64

# 全局变量
question_classifier = None
semantic_matcher = None
qa_database = None
llm_api = None
soil_predictor = None
pest_detector = None  # 添加病虫害检测器变量
is_initialized = False

def init_system():
    """初始化系统"""
    global question_classifier, semantic_matcher, qa_database, llm_api, soil_predictor, pest_detector, is_initialized
    
    if is_initialized:
        print("系统已经初始化，跳过...")
        return True
        
    print("正在初始化问答系统...")
    try:
        # 初始化各个模块
        print("1. 初始化问题分类器...")
        try:
            question_classifier = QuestionClassifier(use_local=True)
            if question_classifier is None:
                raise Exception("问题分类器初始化失败")
            print("   问题分类器加载成功")
        except Exception as e:
            print(f"   问题分类器跳过（BERT模型未下载）: {e}")
            question_classifier = None  # 降级运行，使用LLM分类
        
        print("2. 初始化语义匹配器...")
        try:
            semantic_matcher = SemanticMatcher(use_local=True)
            if semantic_matcher is None:
                raise Exception("语义匹配器初始化失败")
            print("   语义匹配器加载成功")
        except Exception as e:
            print(f"   语义匹配器加载失败: {e}")
            print("   系统将使用纯LLM模式运行（无本地知识库）")
            semantic_matcher = None
        
        print("3. 初始化数据库...")
        qa_database = QADatabase()
        if qa_database is None or not qa_database.qa_data:
            raise Exception("数据库初始化失败或数据为空")
            
        print("4. 初始化 DeepSeek API...")
        api_key = os.environ.get("DEEPSEEK_API_KEY", "")
        if not api_key:
            raise Exception("请在环境变量中设置 DEEPSEEK_API_KEY，或在 .env 文件中配置")
        llm_api = DeepSeekAPI(api_key)
        llm_api.base_url = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
        llm_api.model = os.environ.get("DEEPSEEK_MODEL", "deepseek-v4-pro")
        
        print("5. 初始化土壤墒情预测器...")
        try:
            soil_predictor = SoilPredictor(use_local=True)
            if soil_predictor is None:
                raise Exception("初始化返回None")
            print("   土壤墒情预测器加载成功")
        except Exception as e:
            print(f"   土壤预测器跳过: {e}")
            soil_predictor = None

        print("6. 初始化病虫害检测器...")
        try:
            pest_detector = PestDetector(use_local=True)
            if pest_detector is None:
                raise Exception("初始化返回None")
            print("   病虫害检测器加载成功")
        except Exception as e:
            print(f"   病虫害检测器跳过: {e}")
            pest_detector = None
        
        print("系统初始化完成！")
        is_initialized = True
        return True
    except Exception as e:
        print(f"系统初始化失败: {str(e)}")
        is_initialized = False
        return False

# 初始化系统
init_success = init_system()
if not init_success:
    print("系统初始化失败，退出程序")
    sys.exit(1)

# 创建应用实例
app = FastAPI(
    title="小麦智能助手系统",
    description="基于语义匹配的小麦领域问答系统与病虫害检测系统",
    version="1.0.0"
)

# 添加CORS中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],  # 允许的前端域名
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有HTTP方法
    allow_headers=["*"],  # 允许所有HTTP头
)

# 设置模板
templates = Jinja2Templates(directory=Path(__file__).parent / "templates")

class Question(BaseModel):
    question: str
    use_llm: bool = False
    field_context: Optional[dict] = None
    sensor_contexts: Optional[List[dict]] = None  # 改为支持多个传感器上下文

class SoilPredictionRequest(BaseModel):
    sensor_data: List[Dict]  # 传感器数据列表
    field_info: Optional[Dict] = None  # 地块信息

class PestDetectionResponse(BaseModel):
    success: bool
    process_time: float
    detection_count: int
    detections: List[Dict]
    class_statistics: List[Dict]
    visualized_image: Optional[str] = None  # base64编码的可视化图像
    error: Optional[str] = None
    model_info: Optional[Dict] = None

def check_initialization():
    """检查系统是否已初始化"""
    if not is_initialized:
        raise HTTPException(
            status_code=503,
            detail="系统未初始化完成，请稍后再试"
        )

def cleanup():
    """清理资源"""
    global is_initialized
    print("\n正在关闭系统...")
    is_initialized = False
    # 这里可以添加需要清理的资源
    print("系统已关闭")
    sys.exit(0)

# 注册信号处理函数
signal.signal(signal.SIGINT, lambda sig, frame: cleanup())

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/api/qa")
async def get_answer(question: Question):
    # 检查系统初始化状态
    check_initialization()
    
    try:
        start_time = time.time()
        
        # 1. 问题分类（如果分类器可用）
        if question_classifier is not None:
            question_type = question_classifier.classify(question.question)
            confidence = question_classifier.get_confidence(question.question)
            print(f"问题类型: {question_type}, 置信度: {confidence:.4f}")
        else:
            question_type = "通用问题"
            confidence = 0.0
            print("分类器不可用，直接使用LLM回复")
            question.use_llm = True

        # 如果分类置信度低于阈值，直接使用LLM回复
        if confidence < 0.4:
            print(f"分类置信度过低 ({confidence:.4f})，直接使用LLM回复")
            question.use_llm = True  # 强制使用LLM
            
            llm_answer = llm_api.generate_answer(
                question=question.question,
                max_tokens=1000
            )
            
            total_time = time.time() - start_time
            return {
                "question": question.question,
                "answer": llm_answer,
                "thinking": None,
                "question_type": "未分类",
                "confidence": float(confidence),
                "is_enhanced": True,
                "retrieval_info": {
                    "candidates_count": 0,
                    "retrieval_time": 0,
                    "rerank_time": 0,
                    "similarity_range": [0, 0],
                    "total_time": total_time * 1000
                }
            }
        
        # 2. 检索候选答案（如果语义匹配器可用）
        if semantic_matcher is not None:
            retrieval_start = time.time()
            candidates = semantic_matcher.retrieve_candidates(
                query=question.question,
                question_type=question_type,
                confidence=confidence
            )
            retrieval_time = (time.time() - retrieval_start) * 1000
        else:
            candidates = []
            retrieval_time = 0
        
        if not candidates:
            # 无候选答案时直接使用LLM
            print("无候选答案，直接使用LLM回复")
            llm_answer = llm_api.generate_answer(
                question=question.question,
                max_tokens=1000
            )
            total_time = time.time() - start_time
            return {
                "question": question.question,
                "answer": llm_answer,
                "thinking": None,
                "question_type": question_type,
                "confidence": float(confidence),
                "is_enhanced": True,
                "retrieval_info": {
                    "candidates_count": 0,
                    "retrieval_time": retrieval_time,
                    "rerank_time": 0,
                    "similarity_range": [0, 0],
                    "total_time": total_time * 1000
                }
            }
        
        # 3. 重新排序
        rerank_start = time.time()
        best_match, semantic_confidence = semantic_matcher.rerank(question.question, candidates)
        rerank_time = (time.time() - rerank_start) * 1000  # 转换为毫秒
        
        if not best_match:
            return {
                "question": question.question,
                "answer": "抱歉，没有找到足够相关的答案。",
                "question_type": question_type,
                "confidence": confidence,
                "is_enhanced": False,
                "thinking": None,
                "retrieval_info": {
                    "candidates_count": len(candidates),
                    "retrieval_time": retrieval_time,
                    "rerank_time": rerank_time,
                    "similarity_range": [0, 0]
                }
            }
            
        answer = best_match.get('answer', '')
        
        # 计算相似度范围
        similarities = [c.get('similarity', 0) for c in candidates]
        similarity_range = [min(similarities), max(similarities)] if similarities else [0, 0]
        
        # 4. LLM增强（如果需要）
        thinking = None
        if question.use_llm:
            # 只使用最相关的前3个问答对
            top_candidates = candidates[:3]
            # 确保相似度达到阈值
            filtered_candidates = [c for c in top_candidates if c.get('similarity', 0) >= 0.6]
            
            # 准备上下文信息
            context = ""
            
            # 添加地块信息到上下文
            if question.field_context:
                field_info = question.field_context
                context += f"\n地块信息:\n"
                context += f"- 地块名称: {field_info.get('name', '未知')}\n"
                context += f"- 地块面积: {field_info.get('area', '未知')}亩\n"
                context += f"- 小麦品种: {field_info.get('wheatVariety', '未知')}\n"
                context += f"- 地块状态: {field_info.get('status', '未知')}\n"
                if field_info.get('plantingDate'):
                    context += f"- 种植日期: {field_info.get('plantingDate')}\n"
                if field_info.get('harvestDate'):
                    context += f"- 预计收获日期: {field_info.get('harvestDate')}\n"
            
            # 添加传感器信息到上下文
            if question.sensor_contexts:
                for sensor_index, sensor_info in enumerate(question.sensor_contexts):
                    context += f"\n传感器信息 #{sensor_index+1}:\n"
                    context += f"- 传感器名称: {sensor_info.get('name', '未知')}\n"
                    context += f"- 传感器类型: {sensor_info.get('type', '未知')}\n"
                    if sensor_info.get('lastReading'):
                        reading = sensor_info['lastReading']
                        context += f"- 最新读数: {reading.get('value', '未知')}{reading.get('unit', '')}\n"
                        context += f"- 读数时间: {reading.get('timestamp', '未知')}\n"
                    
                    # 添加传感器历史数据
                    if sensor_info.get('history'):
                        # 检查history是否为字典类型
                        if isinstance(sensor_info['history'], dict):
                            readings = sensor_info['history'].get('readings', [])
                            stats = sensor_info['history'].get('stats', {})
                            
                            context += f"- 历史数据统计:\n"
                            context += f"  - 平均值: {stats.get('average', '未知')}{stats.get('unit', '')}\n"
                            context += f"  - 最小值: {stats.get('min', '未知')}{stats.get('unit', '')}\n"
                            context += f"  - 最大值: {stats.get('max', '未知')}{stats.get('unit', '')}\n"
                        # 如果history是列表类型，直接作为readings使用
                        elif isinstance(sensor_info['history'], list):
                            readings = sensor_info['history']
                            context += f"- 历史数据统计: 无统计信息\n"
                        else:
                            readings = []
                            context += f"- 历史数据统计: 无有效数据\n"
                        
                        # 添加趋势信息
                        if sensor_info.get('trend'):
                            trend = sensor_info['trend']
                            context += f"- 数据趋势: {trend.get('direction', '未知')}\n"
                            context += f"  - 描述: {trend.get('description', '无详细描述')}\n"
                        
                        # 添加最近的几个读数 (最多5个)
                        recent_readings = readings[:5] if readings else []
                        if recent_readings:
                            context += f"- 最近的传感器读数:\n"
                            for idx, reading in enumerate(recent_readings):
                                # 检查reading是否为字典类型
                                if isinstance(reading, dict):
                                    context += f"  {idx+1}. {reading.get('date', '未知')}: {reading.get('value', '未知')}{reading.get('unit', '')}\n"
                                else:
                                    # 如果reading不是字典，直接显示其值
                                    context += f"  {idx+1}. 未知日期: {reading}\n"
            
            enhanced_answer = llm_api.enhance_answer(
                question=question.question,
                original_answer=answer,
                similar_qa_pairs=filtered_candidates,
                max_tokens=1000,
                context=context if context else None
            )
            # 提取思考过程和增强后的答案
            if "<think>" in enhanced_answer:
                thinking, answer = enhanced_answer.split("</think>")
                thinking = thinking.replace("<think>", "").strip()
                answer = answer.strip()
            else:
                answer = enhanced_answer
        
        total_time = time.time() - start_time
        
        return {
            "question": question.question,
            "answer": answer,
            "thinking": thinking,
            "question_type": question_type,
            "confidence": float(confidence),
            "is_enhanced": question.use_llm,
            "retrieval_info": {
                "candidates_count": len(candidates),
                "retrieval_time": retrieval_time,
                "rerank_time": rerank_time,
                "similarity_range": similarity_range,
                "total_time": total_time * 1000  # 转换为毫秒
            }
        }
        
    except Exception as e:
        print(f"处理问题时出错: {str(e)}")
        return {
            "error": f"处理问题时出错: {str(e)}",
            "question": question.question,
            "answer": None,
            "thinking": None,
            "question_type": None,
            "confidence": 0.0,
            "is_enhanced": False,
            "retrieval_info": {
                "candidates_count": 0,
                "retrieval_time": 0,
                "rerank_time": 0,
                "similarity_range": [0, 0],
                "total_time": 0
            }
        }

@app.post("/api/soil/predict")
async def predict_soil_moisture(request: SoilPredictionRequest):
    """预测土壤墒情"""
    # 检查系统初始化状态
    check_initialization()
    
    try:
        start_time = time.time()
        
        # 进行预测
        prediction_result = soil_predictor.predict(request.sensor_data)
        
        # 添加处理时间
        prediction_result["process_time"] = time.time() - start_time
        
        return prediction_result
        
    except Exception as e:
        print(f"土壤墒情预测出错: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"土壤墒情预测失败: {str(e)}"
        )

@app.post("/api/pest/detect", response_model=PestDetectionResponse)
async def detect_pest(
    image: UploadFile = File(...),
    visualize: bool = Form(True),
    conf_threshold: Optional[float] = Form(0.25)
):
    """
    病虫害检测接口
    
    参数:
        image: 上传的图像文件
        visualize: 是否返回可视化结果图像
        conf_threshold: 置信度阈值，默认为0.25
    
    返回:
        检测结果，包含检测到的病虫害信息
    """
    # 检查系统初始化状态
    check_initialization()
    
    try:
        # 检查文件类型
        content_type = image.content_type
        if not content_type.startswith("image/"):
            raise HTTPException(
                status_code=400,
                detail=f"仅支持图像文件，不支持 {content_type}"
            )
        
        # 读取上传的图像文件
        image_data = await image.read()
        
        # 如果自定义了置信度阈值，临时更新检测器的阈值
        original_threshold = pest_detector.conf_threshold
        if conf_threshold is not None and conf_threshold != original_threshold:
            pest_detector.conf_threshold = conf_threshold
        
        try:
            # 执行病虫害检测
            detection_result = pest_detector.detect(image_data)
            
            # 如果检测失败
            if not detection_result["success"]:
                raise HTTPException(
                    status_code=500,
                    detail=f"病虫害检测失败: {detection_result.get('error', '未知错误')}"
                )
            
            # 添加可视化结果（如果需要）
            if visualize and detection_result["detection_count"] > 0:
                vis_image = pest_detector.visualize_detections(
                    image_data, 
                    detection_result["detections"]
                )
                if vis_image:
                    detection_result["visualized_image"] = vis_image
            
            return detection_result
            
        finally:
            # 恢复原始置信度阈值
            if conf_threshold is not None and conf_threshold != original_threshold:
                pest_detector.conf_threshold = original_threshold
                
    except HTTPException:
        raise
    except Exception as e:
        print(f"病虫害检测出错: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"病虫害检测失败: {str(e)}"
        )

@app.post("/api/pest/detect_base64")
async def detect_pest_base64(
    image_data: str,
    visualize: bool = True,
    conf_threshold: Optional[float] = None
):
    """
    使用Base64编码图像进行病虫害检测
    
    参数:
        image_data: Base64编码的图像数据
        visualize: 是否返回可视化结果图像
        conf_threshold: 置信度阈值，默认为0.25
    
    返回:
        检测结果，包含检测到的病虫害信息
    """
    # 检查系统初始化状态
    check_initialization()
    
    try:
        # 如果自定义了置信度阈值，临时更新检测器的阈值
        original_threshold = pest_detector.conf_threshold
        if conf_threshold is not None and conf_threshold != original_threshold:
            pest_detector.conf_threshold = conf_threshold
        
        try:
            # 执行病虫害检测
            detection_result = pest_detector.detect(image_data)
            
            # 如果检测失败
            if not detection_result["success"]:
                raise HTTPException(
                    status_code=500,
                    detail=f"病虫害检测失败: {detection_result.get('error', '未知错误')}"
                )
            
            # 添加可视化结果（如果需要）
            if visualize and detection_result["detection_count"] > 0:
                vis_image = pest_detector.visualize_detections(
                    image_data, 
                    detection_result["detections"]
                )
                if vis_image:
                    detection_result["visualized_image"] = vis_image
            
            return detection_result
            
        finally:
            # 恢复原始置信度阈值
            if conf_threshold is not None and conf_threshold != original_threshold:
                pest_detector.conf_threshold = original_threshold
                
    except HTTPException:
        raise
    except Exception as e:
        print(f"病虫害检测出错: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"病虫害检测失败: {str(e)}"
        )

@app.get("/health")
async def health_check():
    """健康检查接口"""
    return {
        "status": "healthy" if is_initialized else "initializing",
        "classifier": question_classifier is not None,
        "matcher": semantic_matcher is not None,
        "database": qa_database is not None if qa_database else False,
        "data_count": len(qa_database.qa_data) if qa_database else 0,
        "llm_api": llm_api is not None,
        "soil_predictor": soil_predictor is not None,
        "pest_detector": pest_detector is not None  # 添加病虫害检测器状态
    }

if __name__ == "__main__":
    uvicorn.run("src.main:app", host="127.0.0.1", port=8000, reload=False)