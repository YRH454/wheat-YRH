import torch
import torch.nn as nn
import numpy as np
from pathlib import Path
import os
from typing import List, Dict, Optional
import json
from datetime import datetime

class SoilPredictorModel(nn.Module):
    def __init__(self, input_size=12, hidden_size=128, num_layers=2, output_size=1):
        super(SoilPredictorModel, self).__init__()
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=0.2
        )
        self.fc = nn.Linear(hidden_size, output_size)
    
    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        out = self.fc(lstm_out[:, -1, :])
        return out

class SoilPredictor:
    def __init__(self, use_local=True):
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        self.model = None
        self.scaler = None
        self.load_model(use_local)
    
    def load_model(self, use_local=True):
        """加载模型"""
        try:
            print("正在加载土壤墒情预测模型...")
            
            # 获取模型文件路径
            if use_local:
                # 使用本地模型文件
                model_path = Path(__file__).parent.parent.parent.parent / 'soil' / 'best_model.pth'
            else:
                # 使用远程模型文件
                model_path = Path(__file__).parent / 'models' / 'best_model.pth'
            
            print(f"加载模型权重: {model_path}")
            
            # 创建模型实例
            self.model = SoilPredictorModel().to(self.device)
            
            # 加载模型权重
            checkpoint = torch.load(model_path, map_location=self.device)
            
            # 检查checkpoint的结构
            if 'model_state_dict' in checkpoint:
                # 如果是保存的完整checkpoint
                self.model.load_state_dict(checkpoint['model_state_dict'])
            else:
                # 如果是直接保存的模型状态字典
                self.model.load_state_dict(checkpoint)
            
            self.model.eval()
            print("土壤墒情预测模型加载成功！")
            
        except Exception as e:
            print(f"加载土壤墒情预测模型失败: {str(e)}")
            raise
    
    def preprocess_data(self, sensor_data):
        """预处理传感器数据"""
        # 确保数据是numpy数组
        data = np.array([
            [
                item['temperature'],
                item['humidity'],
                item['pressure'],
                item['wind_speed'],
                item['precipitation'],
                item['solar_radiation']
            ] for item in sensor_data
        ])
        
        # 标准化数据
        if self.scaler is None:
            self.scaler = {
                'temperature': {'mean': 25.0, 'std': 5.0},
                'humidity': {'mean': 60.0, 'std': 15.0},
                'pressure': {'mean': 1013.0, 'std': 10.0},
                'wind_speed': {'mean': 3.0, 'std': 2.0},
                'precipitation': {'mean': 0.0, 'std': 5.0},
                'solar_radiation': {'mean': 800.0, 'std': 200.0}
            }
        
        # 标准化每个特征
        normalized_data = []
        for i, (key, value) in enumerate(self.scaler.items()):
            normalized = (data[:, i] - value['mean']) / value['std']
            normalized_data.append(normalized)
        
        # 添加时间特征（小时和分钟）
        current_time = datetime.now()
        hour = current_time.hour / 24.0  # 归一化到[0,1]
        minute = current_time.minute / 60.0  # 归一化到[0,1]
        
        # 添加季节性特征
        month = current_time.month
        season = (month % 12 + 3) // 3  # 1:春, 2:夏, 3:秋, 4:冬
        season_one_hot = np.zeros(4)
        season_one_hot[season - 1] = 1
        
        # 组合所有特征
        features = np.column_stack(normalized_data)
        time_features = np.array([[hour, minute]])
        time_features = np.repeat(time_features, len(data), axis=0)
        season_features = np.repeat(season_one_hot.reshape(1, -1), len(data), axis=0)
        
        # 合并所有特征
        combined_features = np.hstack([features, time_features, season_features])
        
        return combined_features
    
    def predict(self, sensor_data):
        """预测土壤墒情"""
        try:
            if self.model is None:
                raise Exception("模型未加载")
            
            # 预处理数据
            processed_data = self.preprocess_data(sensor_data)
            
            # 转换为tensor
            input_tensor = torch.FloatTensor(processed_data).unsqueeze(0).to(self.device)
            
            # 进行预测
            with torch.no_grad():
                prediction = self.model(input_tensor)
            
            # 将预测结果转换回原始范围
            prediction = prediction.cpu().numpy()[0][0]
            prediction = prediction * 20 + 50  # 假设墒情范围在30-70之间
            
            return {
                "prediction": float(prediction),
                "confidence": 0.95,  # 示例置信度
                "timestamp": str(datetime.now())
            }
            
        except Exception as e:
            print(f"预测失败: {str(e)}")
            raise 