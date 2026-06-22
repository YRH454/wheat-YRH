import pandas as pd
import torch
from torch import nn
from torch.utils.data import Dataset, DataLoader
from transformers import BertTokenizer, BertModel, AdamW
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import numpy as np
import os
import json
import matplotlib.pyplot as plt
import sys
from transformers import logging
from tqdm import tqdm  # 导入tqdm用于进度条显示
logging.set_verbosity_error()  # 设置transformers日志级别
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from src.utils.text_processor import TextProcessor

# 设置模型缓存目录
os.environ['TRANSFORMERS_CACHE'] = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'bert_cache')

class QuestionDataset(Dataset):
    """
    问题分类数据集
    """
    def __init__(self, texts, labels, tokenizer, processor, max_length=128):
        self.texts = texts
        self.labels = labels
        self.tokenizer = tokenizer
        self.processor = processor
        self.max_length = max_length

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        text = str(self.texts[idx])
        label = self.labels[idx]

        # 预处理文本
        processed_text = self.processor.process_text(text)
        
        # 使用tokenizer处理文本
        encoding = self.tokenizer.encode_plus(
            processed_text,
            add_special_tokens=True,
            max_length=self.max_length,
            padding='max_length',
            truncation=True,
            return_attention_mask=True,
            return_tensors='pt'
        )

        return {
            'input_ids': encoding['input_ids'].flatten(),
            'attention_mask': encoding['attention_mask'].flatten(),
            'labels': torch.tensor(label, dtype=torch.long)
        }

class QuestionClassifier(nn.Module):
    """
    基于BERT的问题分类模型
    """
    def __init__(self, num_classes, pretrained_model="bert-base-chinese", cache_dir=None, freeze_layers=8):
        super(QuestionClassifier, self).__init__()
        if cache_dir is None:
            cache_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'bert_cache')
        
        print(f"正在加载预训练模型，使用缓存目录: {cache_dir}")
        self.bert = BertModel.from_pretrained(pretrained_model, cache_dir=cache_dir)
        
        # 冻结BERT底部的n层，只训练顶部层和分类头
        if freeze_layers > 0:
            print(f"冻结BERT底部{freeze_layers}层")
            modules = [self.bert.embeddings, *self.bert.encoder.layer[:freeze_layers]]
            for module in modules:
                for param in module.parameters():
                    param.requires_grad = False
        
        # 简化的分类头，只使用两层，减少计算量
        self.mlp = nn.Sequential(
            nn.Linear(self.bert.config.hidden_size, 512),
            nn.GELU(),  # 使用GELU激活函数，与BERT预训练一致
            nn.Dropout(0.4),  # 增加dropout减少过拟合
            nn.LayerNorm(512),
            nn.Linear(512, num_classes)
        )
        
        # 权重初始化
        self._init_weights(self.mlp)
    
    def _init_weights(self, module):
        """初始化线性层权重"""
        if isinstance(module, nn.Sequential):
            for m in module:
                self._init_weights(m)
        elif isinstance(module, nn.Linear):
            module.weight.data.normal_(mean=0.0, std=0.02)
            if module.bias is not None:
                module.bias.data.zero_()
    
    def forward(self, input_ids, attention_mask):
        """前向传播"""
        # 使用BERT的最后隐藏状态的[CLS]标记
        outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
        pooled_output = outputs.pooler_output
        return self.mlp(pooled_output)

def plot_training_curves(train_losses, val_accuracies):
    """
    绘制训练曲线
    """
    epochs = range(1, len(train_losses) + 1)
    
    plt.figure(figsize=(12, 5))
    
    # 绘制训练损失曲线
    plt.subplot(1, 2, 1)
    plt.plot(epochs, train_losses, 'b-', label='Training Loss')
    plt.title('Training Loss Curve')
    plt.xlabel('Epoch')
    plt.ylabel('Loss')
    plt.legend()
    
    # 绘制验证准确率曲线
    plt.subplot(1, 2, 2)
    plt.plot(epochs, val_accuracies, 'r-', label='Validation Accuracy')
    plt.title('Validation Accuracy Curve')
    plt.xlabel('Epoch')
    plt.ylabel('Accuracy')
    plt.legend()
    
    plt.tight_layout()
    curves_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'results', 'training_curves.png')
    plt.savefig(curves_path)
    plt.close()

def load_data():
    """
    加载数据并进行预处理
    """
    # 读取所有CSV文件
    data_dir = "data/processed"
    all_questions = []
    all_categories = []
    
    # 读取总的CSV文件
    df = pd.read_csv(os.path.join(data_dir, "all_qa.csv"))
    
    # 从文件名确定类别
    for file in os.listdir(data_dir):
        if file.endswith("_qa.csv") and file != "all_qa.csv":
            category = file.replace("_qa.csv", "")
            df_category = pd.read_csv(os.path.join(data_dir, file))
            questions = df_category["question"].tolist()
            categories = [category] * len(questions)
            all_questions.extend(questions)
            all_categories.extend(categories)
    
    return all_questions, all_categories

def prepare_data(questions, categories, text_processor, augment=True):
    """
    准备训练数据，包括数据增强
    """
    processed_questions = []
    processed_categories = []
    
    # 对每个问题进行处理和增强
    for question, category in zip(questions, categories):
        # 处理原始问题
        processed_text = text_processor.process_text(question)
        processed_questions.append(processed_text)
        processed_categories.append(category)
        
        # 数据增强
        if augment:
            augmented_texts = text_processor.augment(processed_text, num_aug=2)
            processed_questions.extend(augmented_texts)
            processed_categories.extend([category] * len(augmented_texts))
    
    # 编码标签
    label_encoder = LabelEncoder()
    encoded_categories = label_encoder.fit_transform(processed_categories)
    
    # 划分训练集和验证集
    X_train, X_val, y_train, y_val = train_test_split(
        processed_questions,
        encoded_categories,
        test_size=0.2,
        random_state=42,
        stratify=encoded_categories
    )
    
    print(f"\n数据集统计:")
    print(f"训练集大小: {len(X_train)}条")
    print(f"验证集大小: {len(X_val)}条")
    print(f"类别数量: {len(label_encoder.classes_)}个")
    print(f"类别分布:")
    for i, label in enumerate(label_encoder.classes_):
        count = sum(y_train == i)
        print(f"  {label}: {count}条 ({count/len(y_train)*100:.2f}%)")
    
    return X_train, X_val, y_train, y_val, label_encoder

def train_model(model, train_loader, val_loader, device, num_epochs=20, label_encoder=None, gradient_accumulation_steps=4):
    """
    训练模型
    """
    # 使用AdamW优化器，降低学习率
    optimizer = AdamW(model.parameters(), lr=1e-5, weight_decay=0.02, eps=1e-8)
    
    # 使用预热的线性学习率调度器
    total_steps = len(train_loader) * num_epochs // gradient_accumulation_steps
    warmup_steps = int(total_steps * 0.1)  # 10%的步数用于预热
    
    def lr_lambda(current_step):
        if current_step < warmup_steps:
            return float(current_step) / float(max(1, warmup_steps))
        return max(0.0, float(total_steps - current_step) / float(max(1, total_steps - warmup_steps)))
    
    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda)
    
    # 使用带标签平滑的交叉熵损失
    criterion = nn.CrossEntropyLoss(label_smoothing=0.1)
    
    best_val_loss = float('inf')
    train_losses = []
    val_accuracies = []
    patience = 5  # 提前停止的耐心值
    no_improve = 0  # 未改善的轮数计数
    
    # 检查是否显示进度条
    show_progress_bar = os.environ.get('SHOW_PROGRESS_BAR', '1') == '1'
    
    print("\n开始训练...")
    print("=" * 50)
    
    global_step = 0
    
    for epoch in range(num_epochs):
        model.train()
        total_loss = 0
        batch_count = 0
        optimizer.zero_grad()
        
        # 训练阶段
        # 根据设置决定是否使用tqdm进度条
        if show_progress_bar:
            train_iterator = tqdm(train_loader, desc=f"Epoch {epoch+1}/{num_epochs} [训练]", 
                                ncols=100, position=0, leave=True)
        else:
            train_iterator = train_loader
            print(f"Epoch {epoch+1}/{num_epochs} [训练] 开始...")
        
        for i, batch in enumerate(train_iterator):
            input_ids = batch['input_ids'].to(device)
            attention_mask = batch['attention_mask'].to(device)
            labels = batch['labels'].to(device)
            
            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            loss = criterion(outputs, labels)
            
            # 梯度累积 - 减少内存使用
            loss = loss / gradient_accumulation_steps
            loss.backward()
            
            # 在给定的累积步数后更新参数
            if (i + 1) % gradient_accumulation_steps == 0 or (i + 1) == len(train_loader):
                # 梯度裁剪
                torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
                
                optimizer.step()
                scheduler.step()
                optimizer.zero_grad()
                global_step += 1
            
            total_loss += loss.item() * gradient_accumulation_steps
            batch_count += 1
            
            # 根据是否显示进度条选择不同的进度显示方式
            current_loss = loss.item() * gradient_accumulation_steps
            current_lr = scheduler.get_last_lr()[0]
            
            if show_progress_bar:
                # 更新tqdm进度条信息
                train_iterator.set_postfix({
                    'loss': f'{current_loss:.4f}',
                    'lr': f'{current_lr:.2e}',
                    'step': global_step
                })
            else:
                # 定期打印进度
                if (i + 1) % (5 * gradient_accumulation_steps) == 0:
                    progress = (i + 1) / len(train_loader) * 100
                    print(f"\r进度: {progress:.1f}% - Step {global_step} - Loss: {current_loss:.4f} - LR: {current_lr:.2e}", end="")
        
        if not show_progress_bar:
            print()  # 打印换行，避免下一行输出覆盖进度信息
            
        avg_loss = total_loss / batch_count
        train_losses.append(avg_loss)
        
        # 验证阶段
        model.eval()
        correct = 0
        total = 0
        val_loss = 0
        
        # 根据设置决定验证阶段是否使用tqdm进度条
        if show_progress_bar:
            val_iterator = tqdm(val_loader, desc=f"Epoch {epoch+1}/{num_epochs} [验证]", 
                              ncols=100, position=0, leave=True)
        else:
            val_iterator = val_loader
            print(f"Epoch {epoch+1}/{num_epochs} [验证] 开始...")
            
        with torch.no_grad():
            for batch in val_iterator:
                input_ids = batch['input_ids'].to(device)
                attention_mask = batch['attention_mask'].to(device)
                labels = batch['labels'].to(device)
                
                outputs = model(input_ids=input_ids, attention_mask=attention_mask)
                loss = criterion(outputs, labels)
                val_loss += loss.item()
                
                _, predicted = torch.max(outputs, 1)
                total += labels.size(0)
                correct += (predicted == labels).sum().item()
                
                # 根据是否显示进度条选择不同的进度显示方式
                if show_progress_bar:
                    current_acc = correct / total if total > 0 else 0
                    val_iterator.set_postfix({'loss': f'{loss.item():.4f}', 'acc': f'{current_acc:.4f}'})
        
        accuracy = correct / total
        val_accuracies.append(accuracy)
        avg_val_loss = val_loss / len(val_loader)
        
        print(f"\nEpoch {epoch+1}/{num_epochs}:")
        print(f"平均训练损失: {avg_loss:.4f}")
        print(f"平均验证损失: {avg_val_loss:.4f}")
        print(f"验证准确率: {accuracy:.4f}")
        print(f"学习率: {scheduler.get_last_lr()[0]:.2e}")
        print("-" * 50)
        
        # 保存最佳模型，基于验证损失而非准确率
        if avg_val_loss < best_val_loss:
            best_val_loss = avg_val_loss
            model_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'best_model.pth')
            torch.save(model.state_dict(), model_path)
            
            if label_encoder is not None:
                # 保存标签编码器
                label_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'label_encoder.json')
                with open(label_path, 'w', encoding='utf-8') as f:
                    json.dump(label_encoder.classes_.tolist(), f, ensure_ascii=False)
            
            no_improve = 0
            print(f"保存新的最佳模型，验证损失: {best_val_loss:.4f}")
        else:
            no_improve += 1
            
        # 提前停止检查
        if no_improve >= patience:
            print(f"\n验证损失已连续{patience}个epoch未提升，停止训练")
            break
    
    # 绘制训练曲线
    plot_training_curves(train_losses, val_accuracies)
    return train_losses, val_accuracies

def main():
    # 设置随机种子以确保可重复性
    torch.manual_seed(42)
    np.random.seed(42)
    
    # 设置缓存目录
    cache_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'bert_cache')
    os.makedirs(cache_dir, exist_ok=True)
    
    # 创建结果目录
    results_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'results')
    os.makedirs(results_dir, exist_ok=True)
    
    # 加载数据
    print("加载数据...")
    questions, categories = load_data()
    
    # 初始化文本处理器
    text_processor = TextProcessor()
    
    # 准备数据
    print("准备数据集...")
    X_train, X_val, y_train, y_val, label_encoder = prepare_data(
        questions, 
        categories, 
        text_processor,
        augment=True
    )
    
    # 初始化tokenizer
    print("初始化分词器...")
    tokenizer = BertTokenizer.from_pretrained('bert-base-chinese', cache_dir=cache_dir)
    
    # 创建数据集
    train_dataset = QuestionDataset(X_train, y_train, tokenizer, text_processor)
    val_dataset = QuestionDataset(X_val, y_val, tokenizer, text_processor)
    
    # 检测设备
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"\n使用设备: {device}")
    
    # 根据CPU环境优化批处理大小
    batch_size = 16  # 对于CPU环境，使用较小的批处理大小
    gradient_accumulation_steps = 4  # 通过梯度累积模拟更大的批处理大小
    
    # 创建数据加载器 - 优化内存使用和加载效率
    print(f"创建数据加载器，批处理大小: {batch_size}，梯度累积步数: {gradient_accumulation_steps}")
    train_loader = DataLoader(
        train_dataset,
        batch_size=batch_size,
        shuffle=True,
        num_workers=2,  # 对于8核CPU，使用2个工作进程
        pin_memory=False,  # CPU环境下关闭pin_memory
        persistent_workers=True if device.type == 'cuda' else False  # 在GPU环境中保持工作进程
    )
    
    val_loader = DataLoader(
        val_dataset,
        batch_size=batch_size * 2,  # 验证时可以使用更大的批处理大小
        shuffle=False,
        num_workers=2,
        pin_memory=False
    )
    
    # 初始化模型，冻结更多层以加速训练
    freeze_layers = 10 if device.type == 'cpu' else 8  # CPU环境冻结更多层
    print(f"初始化模型，冻结{freeze_layers}层BERT编码器层...")
    model = QuestionClassifier(num_classes=len(label_encoder.classes_), freeze_layers=freeze_layers)
    model = model.to(device)
    
    # 计算模型参数
    total_params = sum(p.numel() for p in model.parameters())
    trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"模型总参数量: {total_params:,}")
    print(f"可训练参数量: {trainable_params:,} ({trainable_params/total_params:.2%})")
    
    # 训练模型
    train_losses, val_accuracies = train_model(
        model, 
        train_loader, 
        val_loader, 
        device,
        num_epochs=15,  # 减少轮次数量
        label_encoder=label_encoder,
        gradient_accumulation_steps=gradient_accumulation_steps
    )
    
    print("\n训练完成!")
    print("训练曲线已保存为 '../results/training_curves.png'")

if __name__ == "__main__":
    main() 