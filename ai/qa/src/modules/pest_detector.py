#!/usr/bin/env python
# -*- coding: utf-8 -*-

import os
import sys
from pathlib import Path
import numpy as np
import cv2
import time
from typing import List, Dict, Optional, Tuple, Union
import io
import base64
from PIL import Image

# 检查依赖
try:
    from ultralytics import YOLO
except ImportError:
    print("错误: 缺少必要的依赖 'ultralytics'")
    print("请安装: pip install ultralytics")
    sys.exit(1)

class PestDetector:
    """病虫害检测器类，基于YOLOv8模型实现对小麦病虫害的检测"""
    
    def __init__(self, model_path: str = None, use_local: bool = True, conf_threshold: float = 0.25):
        """
        初始化病虫害检测器
        
        参数:
            model_path: 模型路径，如果为None则使用默认路径
            use_local: 是否使用本地模型，如果为False则尝试从云端加载
            conf_threshold: 置信度阈值，低于此阈值的预测将被过滤
        """
        # 设置模型路径
        if model_path is None:
            # 获取当前文件所在目录
            current_dir = Path(__file__).parent.resolve()
            
            # 检索可能的模型路径位置
            possible_paths = [
                Path("D:/code/bs/project/ai/pest/model/best.pt"),  # 绝对路径
                current_dir / "../../pest/model/best.pt",  # 相对于modules目录
                current_dir / "../../../pest/model/best.pt",  # 相对于src目录
                Path("ai/pest/model/best.pt"),  # 项目根目录
            ]
            
            # 检查每个可能的路径
            model_found = False
            for path in possible_paths:
                if path.exists():
                    model_path = str(path)
                    model_found = True
                    print(f"找到病虫害检测模型: {model_path}")
                    break
            
            if not model_found:
                raise FileNotFoundError("无法找到病虫害检测模型文件，请指定正确的模型路径")
        
        # 设置置信度阈值
        self.conf_threshold = conf_threshold
        
        # 加载模型
        try:
            print(f"正在加载YOLOv8病虫害检测模型: {model_path}")
            self.model = YOLO(model_path)
            print(f"模型加载成功！模型类型: {self.model.task}, 类别数: {len(self.model.names)}")
            
            # 获取类别信息
            self.class_names = self.model.names
            print(f"检测类别: {self.class_names}")
            
        except Exception as e:
            raise RuntimeError(f"加载病虫害检测模型失败: {str(e)}")
    
    def preprocess_image(self, image_data: Union[str, bytes, np.ndarray]) -> np.ndarray:
        """
        处理输入的图像数据，转换为模型所需格式
        
        参数:
            image_data: 图像数据，可以是base64字符串、二进制数据或numpy数组
            
        返回:
            处理后的图像数组
        """
        try:
            # 如果是base64字符串，先解码
            if isinstance(image_data, str) and image_data.startswith(('data:image', 'base64:')):
                # 移除前缀
                if image_data.startswith('data:image'):
                    image_data = image_data.split(',')[1]
                elif image_data.startswith('base64:'):
                    image_data = image_data[7:]
                
                # 解码base64
                image_data = base64.b64decode(image_data)
            
            # 如果是二进制数据，转换为numpy数组
            if isinstance(image_data, bytes) or isinstance(image_data, bytearray):
                nparr = np.frombuffer(image_data, np.uint8)
                image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                
                # 转换为RGB (YOLOv8期望RGB格式)
                image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
                
            # 如果已经是numpy数组
            elif isinstance(image_data, np.ndarray):
                # 检查是否需要转换颜色空间
                if image_data.shape[2] == 3:  # 彩色图像
                    if not isinstance(image_data[0,0,0], np.uint8):
                        # 如果不是uint8类型，尝试转换
                        image_data = (image_data * 255).astype(np.uint8)
                    image = cv2.cvtColor(image_data, cv2.COLOR_BGR2RGB)
                else:
                    image = image_data
            else:
                raise ValueError("不支持的图像数据类型")
            
            return image
            
        except Exception as e:
            raise ValueError(f"图像预处理失败: {str(e)}")
    
    def detect(self, image_data: Union[str, bytes, np.ndarray]) -> Dict:
        """
        对输入图像进行病虫害检测
        
        参数:
            image_data: 图像数据，可以是base64字符串、二进制数据或numpy数组
            
        返回:
            检测结果字典，包含检测到的病虫害类型、位置和置信度
        """
        try:
            start_time = time.time()
            
            # 预处理图像
            image = self.preprocess_image(image_data)
            
            # 执行检测
            results = self.model.predict(
                source=image,
                conf=self.conf_threshold,
                verbose=False
            )
            
            # 处理检测结果
            result = results[0]  # 只处理第一张图片的结果
            
            # 获取检测框、类别和置信度
            boxes = result.boxes.xyxy.cpu().numpy() if len(result.boxes) > 0 else np.array([])
            classes = result.boxes.cls.cpu().numpy() if len(result.boxes) > 0 else np.array([])
            confidences = result.boxes.conf.cpu().numpy() if len(result.boxes) > 0 else np.array([])
            
            # 构建检测结果列表
            detections = []
            for i, (box, cls, conf) in enumerate(zip(boxes, classes, confidences)):
                class_id = int(cls)
                class_name = self.class_names[class_id]
                
                detection = {
                    "id": i,
                    "class_id": class_id,
                    "class_name": class_name,
                    "confidence": float(conf),
                    "box": {
                        "x1": float(box[0]),
                        "y1": float(box[1]),
                        "x2": float(box[2]),
                        "y2": float(box[3]),
                        "width": float(box[2] - box[0]),
                        "height": float(box[3] - box[1])
                    }
                }
                detections.append(detection)
            
            # 按置信度排序
            detections = sorted(detections, key=lambda x: x["confidence"], reverse=True)
            
            # 统计每个类别的数量
            class_counts = {}
            for det in detections:
                class_name = det["class_name"]
                class_counts[class_name] = class_counts.get(class_name, 0) + 1
            
            # 转换为列表格式，按数量排序
            class_stats = [{"name": k, "count": v} for k, v in class_counts.items()]
            class_stats = sorted(class_stats, key=lambda x: x["count"], reverse=True)
            
            # 创建完整的结果字典
            result_dict = {
                "success": True,
                "process_time": time.time() - start_time,
                "detection_count": len(detections),
                "detections": detections,
                "class_statistics": class_stats,
                "model_info": {
                    "model_type": "YOLOv8",
                    "confidence_threshold": self.conf_threshold,
                    "classes": self.class_names
                }
            }
            
            return result_dict
            
        except Exception as e:
            return {
                "success": False,
                "error": f"检测过程中出错: {str(e)}",
                "process_time": time.time() - start_time if 'start_time' in locals() else 0,
                "detection_count": 0,
                "detections": [],
                "class_statistics": []
            }
    
    def visualize_detections(self, image_data: Union[str, bytes, np.ndarray], detections: List[Dict]) -> bytes:
        """
        在图像上可视化检测结果
        
        参数:
            image_data: 原始图像数据
            detections: 检测结果列表
            
        返回:
            标注后的图像的base64编码
        """
        try:
            # 预处理图像
            image = self.preprocess_image(image_data)
            
            # 转换为OpenCV格式(RGB->BGR)
            image_cv = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)
            
            # 定义颜色映射，循环使用这些颜色
            colors = [
                (255, 0, 0),     # 红
                (0, 255, 0),     # 绿
                (0, 0, 255),     # 蓝
                (255, 255, 0),   # 黄
                (255, 0, 255),   # 洋红
                (0, 255, 255),   # 青
                (128, 0, 0),     # 深红
                (0, 128, 0),     # 深绿
                (0, 0, 128),     # 深蓝
                (128, 128, 0),   # 橄榄
                (128, 0, 128),   # 紫
                (0, 128, 128),   # 蓝绿
            ]
            
            # 绘制检测框和标签
            for det in detections:
                # 获取框坐标
                x1, y1 = int(det["box"]["x1"]), int(det["box"]["y1"])
                x2, y2 = int(det["box"]["x2"]), int(det["box"]["y2"])
                
                # 获取类别和置信度
                class_name = det["class_name"]
                confidence = det["confidence"]
                
                # 为每个类别分配颜色
                color = colors[det["class_id"] % len(colors)]
                
                # 绘制边界框
                cv2.rectangle(image_cv, (x1, y1), (x2, y2), color, 2)
                
                # 准备标签文本
                label = f"{class_name}: {confidence:.2f}"
                
                # 获取文本大小
                (text_width, text_height), baseline = cv2.getTextSize(
                    label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 2
                )
                
                # 绘制标签背景
                cv2.rectangle(
                    image_cv, 
                    (x1, y1 - text_height - 10), 
                    (x1 + text_width, y1), 
                    color, 
                    -1
                )
                
                # 绘制标签文本
                cv2.putText(
                    image_cv,
                    label,
                    (x1, y1 - 5),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.5,
                    (255, 255, 255),
                    2
                )
            
            # 将图像转换为base64
            _, buffer = cv2.imencode('.jpg', image_cv)
            img_base64 = base64.b64encode(buffer).decode('utf-8')
            
            return img_base64
            
        except Exception as e:
            print(f"可视化检测结果失败: {str(e)}")
            return None

# 用于测试模块的主函数
if __name__ == "__main__":
    # 测试代码
    model_path = "D:/code/bs/project/ai/pest/model/best.pt"
    
    try:
        # 初始化检测器
        detector = PestDetector(model_path=model_path)
        
        # 加载测试图像
        test_image = "path/to/test/image.jpg"
        if Path(test_image).exists():
            # 读取图像文件
            with open(test_image, "rb") as f:
                image_data = f.read()
            
            # 进行检测
            results = detector.detect(image_data)
            
            # 打印检测结果
            print(f"检测到 {results['detection_count']} 个目标:")
            for i, det in enumerate(results["detections"]):
                print(f"  {i+1}. {det['class_name']}: {det['confidence']:.2f}")
                
            # 可视化结果
            if results["detection_count"] > 0:
                vis_image = detector.visualize_detections(image_data, results["detections"])
                if vis_image:
                    # 保存可视化结果
                    with open("detection_result.jpg", "wb") as f:
                        f.write(base64.b64decode(vis_image))
                    print("可视化结果已保存为 detection_result.jpg")
                
        else:
            print(f"测试图像不存在: {test_image}")
            
    except Exception as e:
        print(f"测试失败: {str(e)}") 