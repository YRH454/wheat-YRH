# 深度学习小麦种植监测平台

## 项目简介

深度学习小麦种植监测平台是一个集成多种先进AI技术的智能农业解决方案，主要功能包括：

- **智能问答系统**：基于大语言模型与RAG技术，提供小麦种植专业知识
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_101754_localhost.jpg)
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_10195_localhost.jpg)
- **土壤墒情预测**：采用LSTM神经网络实时预测土壤墒情变化
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_101432_localhost.jpg)
- **病虫害监测**：基于YOLOv8算法的实时病虫害检测与识别
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_101650_localhost.jpg)
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_101721_localhost.jpg)
- **地块管理**：
![输入图片说明](images/image.png)
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_102038_localhost.jpg)
- **设备管理（模拟传感器设备和数据）**：
![输入图片说明](images/%E5%B1%8F%E5%B9%95%E6%88%AA%E5%9B%BE_9-4-2025_102119_localhost.jpg)


## 技术栈

### AI服务
- **大语言模型**：DeepSeek、其他可切换模型
- **RAG技术**：FAISS向量数据库
- **深度学习框架**：PyTorch、TensorFlow
- **计算机视觉**：YOLOv8
- **时序预测**：LSTM
- **API服务**：FastAPI、Flask

### 后端
- **框架**：Node.js
- **数据库**：MongoDB

### 前端
- **框架**：vue.js
- **图表可视化**：ECharts
- **地图服务**：高德地图

## 系统要求

- Python 3.8+
- Node.js 16+
- NPM 8+
- CUDA支持（推荐用于YOLOv8和LSTM模型加速）

## 安装步骤

### 1. 克隆仓库

```bash
git clone https://github.com/yourusername/wheat-monitoring-platform.git
cd wheat-monitoring-platform
```

### 2. 安装AI服务依赖

```bash
cd ai
pip install -r requirements.txt
```

### 3. 安装后端依赖

```bash
cd ../backend
npm install
```

### 4. 安装前端依赖

```bash
cd ../frontend
npm install
```

### 5. 手动下载models--bert-base-chinese模型文件放到```D:\code\bs\project-副本\ai\qa\models\bert_cache```下

### 6. 问句分类模型需要自己手动训练，训练文件目录：```D:\code\bs\project-副本\ai\qa\src\train_classifier.py"```

## 启动服务

### 1. 启动AI服务

```bash
cd ai
python run.py
```

AI服务将在`http://localhost:8000`上运行。

### 2. 启动后端服务

```bash
cd backend
npm run dev
```

后端服务将在`http://localhost:5000`上运行。

### 3. 启动前端服务

```bash
cd frontend
npm run dev
```

前端服务将在`http://localhost:3000`上运行。

## 切换模型

可以通过API请求或管理界面切换不同的大语言模型：

```bash
curl -X POST http://localhost:5000/api/set_model -H "Content-Type: application/json" -d '{"model_name": "deepseek"}'
```

或者在前端管理界面中选择要使用的模型。

## 功能访问

启动完成后，在浏览器中访问`http://localhost:3000`即可使用平台的所有功能。

## 故障排除

- 如遇AI服务启动失败，请检查GPU驱动和CUDA是否正确安装
- 模型加载错误通常是由路径配置不正确导致
- 前后端连接问题请检查网络端口设置和防火墙配置

## 许可证

本项目采用MIT许可证。
