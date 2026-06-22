import os
import shutil
import random
from pathlib import Path

def split_dataset(train_ratio=0.8):
    # 设置路径
    dataset_root = Path('D:/python/mzb/wheat/datasets')
    images_dir = dataset_root / 'images'
    labels_dir = dataset_root / 'labels'
    
    # 创建验证集目录
    val_images_dir = images_dir / 'val'
    val_labels_dir = labels_dir / 'val'
    val_images_dir.mkdir(exist_ok=True)
    val_labels_dir.mkdir(exist_ok=True)
    
    # 获取所有训练图像
    train_images = list((images_dir / 'train').glob('*.jpg'))
    if not train_images:
        train_images = list((images_dir / 'train').glob('*.png'))
    
    # 计算验证集大小
    val_size = int(len(train_images) * (1 - train_ratio))
    
    # 随机选择验证集图像
    random.seed(42)  # 设置随机种子以确保可重复性
    val_images = random.sample(train_images, val_size)
    
    print(f'总图像数: {len(train_images)}')
    print(f'验证集图像数: {val_size}')
    
    # 移动文件到验证集
    for img_path in val_images:
        # 移动图像
        img_name = img_path.name
        shutil.move(str(img_path), str(val_images_dir / img_name))
        
        # 移动对应的标签文件
        label_name = img_name.rsplit('.', 1)[0] + '.txt'
        label_path = labels_dir / 'train' / label_name
        if label_path.exists():
            shutil.move(str(label_path), str(val_labels_dir / label_name))
    
    print('数据集拆分完成！')
    print(f'训练集图像: {len(list((images_dir / "train").glob("*.jpg")))}')
    print(f'验证集图像: {len(list(val_images_dir.glob("*.jpg")))}')

if __name__ == '__main__':
    split_dataset() 