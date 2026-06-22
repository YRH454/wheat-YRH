# 小麦种植建议接口使用指南

本指南介绍如何使用新增的小麦种植建议接口，该接口能够基于地块信息和传感器数据，自动生成适合该地块的小麦种植建议。

## 接口说明

### 种植建议接口
- **URL**: POST http://localhost:8000/api/farming/suggestion
- **功能**: 分析地块和传感器数据，生成简短的小麦种植建议
- **请求参数**:
  ```json
  {
    "field_info": {  // 地块信息（必需）
      "name": "地块名称",
      "area": 15.5,  // 面积（亩）
      "wheatVariety": "小麦品种名称",
      "status": "生长中",  // 地块状态
      "plantingDate": "2024-02-15",  // 种植日期
      "harvestDate": "2024-06-10"  // 预计收获日期（可选）
    },
    "sensor_data": [  // 传感器数据列表（必需）
      {
        "timestamp": "2024-03-20 08:00:00",
        "temperature": 18.5,  // 温度（°C）
        "humidity": 65.2,  // 湿度（%）
        "pressure": 1013.5,  // 气压（hPa）
        "wind_speed": 3.2,  // 风速（m/s）
        "precipitation": 0.0,  // 降水量（mm）
        "solar_radiation": 750.5  // 太阳辐射（W/m²）
      },
      // 更多传感器数据点...
    ],
    "history_data": {  // 历史数据（可选）
      "soil_moisture": {
        "average": 62.5,  // 平均土壤墒情（%）
        "trend": "过去一周略有下降"  // 趋势描述
      },
      "growth_stage": "抽穗期"  // 当前生长阶段
    }
  }
  ```
- **返回格式**:
  ```json
  {
    "suggestion": "基于当前数据分析，您的小麦处于抽穗期，土壤墒情适中...",  // 种植建议内容
    "field_name": "测试地块A",  // 地块名称
    "process_time": 1.25,  // 处理时间（秒）
    "timestamp": "2024-03-27 15:30:45"  // 生成建议的时间戳
  }
  ```

## 使用示例

### Python示例

```python
import requests
import json

# 服务器地址
API_URL = "http://localhost:8000/api/farming/suggestion"

# 准备请求数据
request_data = {
    "field_info": {
        "name": "北区试验田",
        "area": 22.5,
        "wheatVariety": "郑麦366",
        "status": "生长中",
        "plantingDate": "2024-02-10",
        "harvestDate": "2024-06-15"
    },
    "sensor_data": [
        {
            "timestamp": "2024-03-26 08:00:00",
            "temperature": 19.5,
            "humidity": 62.3,
            "pressure": 1014.2,
            "wind_speed": 2.8,
            "precipitation": 0.0,
            "solar_radiation": 780.5
        },
        {
            "timestamp": "2024-03-26 14:00:00",
            "temperature": 24.2,
            "humidity": 58.1,
            "pressure": 1012.5,
            "wind_speed": 3.5,
            "precipitation": 0.0,
            "solar_radiation": 920.3
        }
        # 更多数据点...
    ],
    "history_data": {
        "soil_moisture": {
            "average": 60.5,
            "trend": "稳定"
        },
        "growth_stage": "抽穗期"
    }
}

# 发送请求
response = requests.post(
    API_URL,
    json=request_data,
    timeout=30
)

# 处理响应
if response.status_code == 200:
    result = response.json()
    print("种植建议:")
    print(result["suggestion"])
else:
    print(f"请求失败，状态码: {response.status_code}")
    print(f"错误信息: {response.text}")
```

### 命令行示例

```bash
curl -X POST "http://localhost:8000/api/farming/suggestion" \
     -H "Content-Type: application/json" \
     -d '{
       "field_info": {
         "name": "东区试验田",
         "area": 18.0,
         "wheatVariety": "偃展9618",
         "status": "生长中",
         "plantingDate": "2024-02-12"
       },
       "sensor_data": [
         {
           "timestamp": "2024-03-26 09:00:00",
           "temperature": 20.1,
           "humidity": 63.5,
           "pressure": 1013.8,
           "wind_speed": 3.1,
           "precipitation": 0.0,
           "solar_radiation": 765.2
         }
       ],
       "history_data": {
         "soil_moisture": {
           "average": 58.2,
           "trend": "略有下降"
         },
         "growth_stage": "抽穗期"
       }
     }'
```

## 测试脚本

项目中包含了一个测试脚本 `test_farming_suggestion.py`，可以用来测试该接口的功能。运行以下命令执行测试：

```bash
python test_farming_suggestion.py
```

该脚本会生成随机的传感器数据，模拟一个测试地块的情况，并调用接口生成种植建议。

## 注意事项

1. 传感器数据应尽可能包含多个时间点的数据，以便系统能够分析数据趋势
2. 生长阶段信息对于生成针对性建议非常重要
3. 接口生成的建议主要基于传感器数据的统计平均值和当前生长阶段
4. 建议内容会根据不同的环境条件和生长阶段而变化
5. 在实际应用中，应根据作物的实际情况调整种植措施，不应完全依赖系统生成的建议

## 接口集成

该接口可以轻松集成到现有的农业管理系统中，用于自动化生成种植建议。您可以：

1. 在前端页面添加一个"获取种植建议"按钮
2. 定期（如每天）自动调用接口，生成最新的种植建议
3. 将接口与预警系统集成，当检测到异常数据时自动提供处理建议

## 错误处理

接口可能返回以下错误：

1. 400 - 请求参数错误（检查请求格式是否正确）
2. 500 - 服务器内部错误（可能是数据处理或模型预测过程中出错）
3. 503 - 服务未初始化（系统正在启动中）

遇到错误时，响应中会包含详细的错误信息，可用于故障排查。 