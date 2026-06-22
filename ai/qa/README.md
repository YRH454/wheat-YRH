# 小麦问答系统

基于语义匹配和大语言模型的小麦领域智能问答系统，支持问题分类、语义检索、答案匹配和LLM增强回答等功能。

## 系统架构

系统主要包含以下模块：

1. 问句分类模块：对输入的问题进行分类，识别问题类型和领域
2. 语义匹配模块：
   - 问句召回：基于FAISS检索相似问题
   - 问句重排：对候选问题进行精排序
   - 答案匹配：智能匹配最相关的答案
3. LLM增强模块：
   - 通过大语言模型API提供更智能的问答服务
   - 支持上下文理解和多轮对话
4. 数据库模块：
   - 管理问答对数据的存储和检索
   - 支持实时更新和维护问答库

## 环境要求

- Python 3.8+
- CPU环境（AMD R7-5800H）
- 16GB内存
- 网络连接（用于访问LLM API）

## 安装步骤

1. 创建并激活虚拟环境：
```bash
python -m venv .venv
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # Linux/Mac
```

2. 安装依赖：
```bash
pip install -r requirements.txt
```

3. 下载预训练模型：
```bash
# 问句分类模型
python src/train_classifier.py --download-only

# BERT模型（用于语义匹配）
# 系统会在首次运行时自动下载
```

## 使用说明

1. 启动服务：
```bash
python src/main.py
```

2. 访问API接口：

### 问答接口
- **URL**: POST http://localhost:8000/api/qa
- **功能**: 根据用户问题返回相关答案，支持普通问答和LLM增强问答
- **请求参数**:
  ```json
  {
    "question": "小麦什么时候播种最好？",  // 必填，用户问题
    "use_llm": false                    // 可选，是否使用LLM增强，默认false
  }
  ```
- **返回格式**:
  ```json
  {
    "question": "小麦什么时候播种最好？",  // 原始问题
    "answer": "一般在秋季9-10月播种最佳...",  // 回答内容
    "thinking": "根据农业知识，小麦属于冬季作物...",  // LLM思考过程，仅在use_llm=true时可能返回
    "question_type": "种植技术",  // 问题分类
    "confidence": 0.92,  // 分类置信度
    "is_enhanced": false,  // 是否经过LLM增强
    "retrieval_info": {  // 检索相关信息
      "candidates_count": 10,  // 候选答案数量
      "retrieval_time": 45.2,  // 检索耗时(毫秒)
      "rerank_time": 12.8,  // 重排序耗时(毫秒)
      "similarity_range": [0.65, 0.95],  // 相似度范围
      "total_time": 120.5  // 总处理时间(毫秒)
    }
  }
  ```

### 健康检查接口
- **URL**: GET http://localhost:8000/health
- **功能**: 检查系统各组件运行状态
- **返回格式**:
  ```json
  {
    "status": "healthy",  // 系统状态：healthy或initializing
    "classifier": true,  // 分类器是否正常
    "matcher": true,  // 匹配器是否正常
    "database": true,  // 数据库是否正常
    "data_count": 1500,  // 问答对数量
    "llm_api": true  // LLM API是否正常
  }
  ```

3. 接口示例：
```bash
# 基础问答
curl -X POST "http://localhost:8000/api/qa" \
     -H "Content-Type: application/json" \
     -d '{"question": "小麦什么时候播种最好？"}'

# LLM增强问答
curl -X POST "http://localhost:8000/api/qa" \
     -H "Content-Type: application/json" \
     -d '{"question": "小麦什么时候播种最好？", "use_llm": true}'
```

## 目录结构

```
.
├── data/                    # 数据目录
│   └── processed_qa.json   # 处理后的问答对数据
├── models/                  # 模型目录
│   ├── question_classifier/ # 问题分类模型
│   └── faiss_index/       # FAISS索引文件
├── src/                    # 源代码目录
│   ├── main.py            # 主程序入口
│   ├── train_classifier.py # 分类器训练脚本
│   ├── process_qa.py      # 问答数据处理脚本
│   └── modules/           # 功能模块
│       ├── question_classifier.py  # 问题分类模块
│       ├── semantic_matcher.py     # 语义匹配模块
│       ├── llm_api.py             # LLM接口模块
│       └── database.py            # 数据库操作模块
├── test_qa.py             # 测试脚本
├── requirements.txt       # 项目依赖
└── README.md             # 项目说明文档
```

## 主要依赖

- fastapi (>=0.104.1): Web框架
- uvicorn (>=0.24.0): ASGI服务器
- transformers (>=4.35.2): 深度学习模型库
- faiss-cpu (>=1.7.4): 向量检索引擎
- torch: 深度学习框架
- pandas (>=2.1.3): 数据处理
- pydantic (>=2.5.2): 数据验证
- requests (>=2.31.0): HTTP客户端

## 注意事项

1. 首次运行时会自动下载BERT预训练模型，请确保网络连接正常
2. 系统针对CPU环境进行了优化，无需GPU
3. 建议使用虚拟环境运行项目，避免依赖冲突
4. LLM API调用需要配置相应的密钥和参数

## 维护说明

1. 问答数据更新：
   - 直接修改 `data/processed_qa.json` 文件
   - 使用数据库模块的API进行增删改查
   - 运行 `process_qa.py` 处理新增数据

2. 模型更新：
   - 问句分类模型：运行 `train_classifier.py` 重新训练
   - 语义匹配模型：替换BERT模型或重建FAISS索引
   - LLM配置：在 `llm_api.py` 中更新API参数

3. 性能优化：
   - 系统已针对CPU环境（AMD R7-5800H）优化
   - 可通过调整批处理大小和并发参数提升性能
   - 建议定期更新FAISS索引以维持检索效率

## 测试

运行测试：
```bash
python test_qa.py
```

测试覆盖：
- 问答接口功能测试
- 语义匹配准确性测试
- LLM集成测试
- 性能压力测试