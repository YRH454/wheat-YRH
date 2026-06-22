import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import requests
import json
from datetime import datetime, timedelta
import random

# 服务器地址
API_URL = "http://localhost:8000/api/farming/suggestion"

def generate_random_sensor_data(days=7, readings_per_day=4):
    """生成随机传感器数据，模拟最近几天的数据"""
    sensor_data = []
    
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    total_readings = days * readings_per_day
    
    # 生成随机的初始值和趋势
    base_temp = random.uniform(15, 25)  # 基础温度
    base_humidity = random.uniform(40, 70)  # 基础湿度
    base_pressure = random.uniform(1000, 1020)  # 基础气压
    base_wind = random.uniform(1, 8)  # 基础风速
    base_precip = random.uniform(0, 2)  # 基础降水量
    base_solar = random.uniform(600, 900)  # 基础太阳辐射
    
    # 设置趋势
    temp_trend = random.uniform(-0.5, 0.5)  # 温度变化趋势
    humidity_trend = random.uniform(-1, 1)  # 湿度变化趋势
    
    for i in range(total_readings):
        # 计算当前时间点
        time_point = start_date + timedelta(days=i/readings_per_day)
        
        # 添加随机波动和趋势
        current_temp = base_temp + temp_trend * i/4 + random.uniform(-2, 2)
        current_humidity = base_humidity + humidity_trend * i/4 + random.uniform(-5, 5)
        current_pressure = base_pressure + random.uniform(-5, 5)
        current_wind = base_wind + random.uniform(-1, 1)
        current_precip = max(0, base_precip + random.uniform(-0.5, 0.5))
        current_solar = base_solar + random.uniform(-100, 100)
        
        # 创建传感器数据点
        data_point = {
            "timestamp": time_point.strftime("%Y-%m-%d %H:%M:%S"),
            "temperature": round(current_temp, 1),
            "humidity": round(current_humidity, 1),
            "pressure": round(current_pressure, 1),
            "wind_speed": round(current_wind, 1),
            "precipitation": round(current_precip, 1),
            "solar_radiation": round(current_solar, 1)
        }
        
        sensor_data.append(data_point)
    
    return sensor_data

def test_farming_suggestion():
    """测试小麦种植建议API"""
    try:
        # 准备测试数据
        field_info = {
            "name": "测试地块A",
            "area": 15.5,
            "wheatVariety": "郑麦366",
            "status": "生长中",
            "plantingDate": "2024-02-15",
            "harvestDate": "2024-06-10"
        }
        
        # 生成随机传感器数据
        sensor_data = generate_random_sensor_data(days=7, readings_per_day=4)
        
        # 准备历史数据
        history_data = {
            "soil_moisture": {
                "average": 62.5,
                "trend": "过去一周略有下降"
            },
            "growth_stage": "抽穗期"
        }
        
        # 构建请求数据
        request_data = {
            "field_info": field_info,
            "sensor_data": sensor_data,
            "history_data": history_data
        }
        
        print("\n正在测试小麦种植建议API...")
        print(f"请求URL: {API_URL}")
        print(f"地块名称: {field_info['name']}")
        print(f"小麦品种: {field_info['wheatVariety']}")
        print(f"生长阶段: {history_data['growth_stage']}")
        print(f"传感器数据点数量: {len(sensor_data)}")
        
        # 发送请求
        response = requests.post(
            API_URL,
            json=request_data,
            timeout=30
        )
        
        # 检查响应
        if response.status_code == 200:
            result = response.json()
            print("\n✅ 请求成功！")
            print(f"处理时间: {result.get('process_time', 0):.2f}秒")
            print(f"时间戳: {result.get('timestamp', '')}")
            print("\n小麦种植建议:")
            print("-" * 50)
            print(result.get('suggestion', '未返回建议'))
            print("-" * 50)
        else:
            print(f"\n❌ 请求失败，状态码: {response.status_code}")
            print(f"错误信息: {response.text}")
        
    except Exception as e:
        print(f"\n❌ 测试过程中出错: {str(e)}")

if __name__ == "__main__":
    test_farming_suggestion() 