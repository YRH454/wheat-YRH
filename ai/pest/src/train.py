from ultralytics import YOLO
import torch

def main():
    # 检查是否有可用的GPU
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(f'使用设备: {device}')

    # 加载预训练模型
    model = YOLO('yolov8n.pt')

    # 训练模型
    results = model.train(
        data='D:/python/mzb/wheat/datasets/dataset.yaml',      # 数据集配置文件路径
        epochs=100,                        # 训练轮数
        imgsz=640,                        # 图像大小
        batch=16,                         # 批次大小
        device=device,                    # 训练设备
        workers=4,                        # 数据加载的工作进程数
        patience=50,                      # 早停的轮数
        save=True,                        # 保存模型
        project='runs/train',             # 保存结果的项目名称
        name='exp1',                      # 实验名称
        exist_ok=True,                    # 如果实验目录已存在则覆盖
        pretrained=True,                  # 使用预训练权重
        optimizer='auto',                 # 优化器选择
        verbose=True,                     # 显示详细训练信息
        seed=42,                         # 随机种子
        amp=False                        # 禁用自动混合精度训练
    )

if __name__ == '__main__':
    main() 