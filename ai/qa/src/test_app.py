import os
import sys
from pathlib import Path

# 添加项目根目录到Python路径
project_root = Path(__file__).parent.parent
sys.path.append(str(project_root))

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from typing import Optional, List
import uvicorn
from src.modules.question_classifier import QuestionClassifier
from src.modules.semantic_matcher import SemanticMatcher
from src.modules.database import QADatabase
import time

# 创建FastAPI应用
app = FastAPI(
    title="RAG系统测试界面",
    description="用于测试RAG系统性能的Web界面",
    version="1.0.0"
)

# 挂载静态文件
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")

# 设置模板
templates = Jinja2Templates(directory=Path(__file__).parent / "templates")

# 全局变量
question_classifier = None
semantic_matcher = None
qa_database = None
is_initialized = False

def init_system():
    """初始化系统"""
    global question_classifier, semantic_matcher, qa_database, is_initialized
    
    if is_initialized:
        print("系统已经初始化，跳过...")
        return True
        
    print("正在初始化测试系统...")
    try:
        # 初始化各个模块
        print("1. 初始化问题分类器...")
        question_classifier = QuestionClassifier(use_local=True)
        if question_classifier is None:
            raise Exception("问题分类器初始化失败")
        
        print("2. 初始化语义匹配器...")
        semantic_matcher = SemanticMatcher(use_local=True)
        if semantic_matcher is None:
            raise Exception("语义匹配器初始化失败")
        
        print("3. 初始化数据库...")
        qa_database = QADatabase()
        if qa_database is None or not qa_database.qa_data:
            raise Exception("数据库初始化失败或数据为空")
        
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

class TestRequest(BaseModel):
    question: str
    expected_type: Optional[str] = None
    expected_answer: Optional[str] = None

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    """返回测试界面"""
    return templates.TemplateResponse("test.html", {"request": request})

@app.post("/api/test")
async def test_qa(request: TestRequest):
    """测试问答系统"""
    try:
        start_time = time.time()
        
        # 1. 问题分类
        question_type = question_classifier.classify(request.question)
        confidence = question_classifier.get_confidence(request.question)
        
        # 2. 语义检索
        candidates = semantic_matcher.retrieve_candidates(
            query=request.question,
            question_type=question_type,
            confidence=confidence,
            top_k=5
        )
        
        # 3. 计算处理时间
        process_time = time.time() - start_time
        
        return {
            "question": request.question,
            "question_type": question_type,
            "confidence": float(confidence),
            "top_k": 5,
            "process_time": process_time,
            "candidates": [
                {
                    "answer": c["answer"],
                    "type": c["type"],
                    "similarity": float(c["similarity"])
                }
                for c in candidates
            ]
        }
        
    except Exception as e:
        print(f"测试过程出错: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("test_app:app", host="127.0.0.1", port=8001, reload=True) 