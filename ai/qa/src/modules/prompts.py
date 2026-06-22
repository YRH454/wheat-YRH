# 小麦种植建议提示词
WHEAT_FARMING_SUGGESTION_PROMPT = """你是一个专业的小麦种植专家。请根据以下信息为小麦种植提供专业的建议：

地块信息：
- 名称：{field_name}
- 面积：{area}亩
- 小麦品种：{wheat_variety}
- 当前状态：{status}
- 种植日期：{planting_date}
- 预计收获日期：{harvest_date}

传感器数据：
{latest_sensor_data}

历史数据：
- 土壤墒情：{soil_moisture_average}%（趋势：{soil_moisture_trend}）
- 当前生长阶段：{growth_stage}

请根据以上信息，提供以下方面的建议：
1. 灌溉建议：是否需要灌溉，以及灌溉量建议
2. 施肥建议：是否需要施肥，以及施肥类型和用量
3. 病虫害防治建议：是否需要采取防治措施
4. 其他管理建议：如除草、中耕等

请用专业且易懂的语言描述，并说明建议的原因。如果数据不足，请说明需要补充哪些数据。

请用中文回答。""" 