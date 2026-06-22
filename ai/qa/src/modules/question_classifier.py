import torch
from transformers import BertTokenizer, BertModel
import numpy as np
import os
import json
from torch import nn
import re

class QuestionClassifierModel(nn.Module):
    def __init__(self, num_labels, pretrained_model="bert-base-chinese", cache_dir=None):
        super().__init__()
        self.bert = BertModel.from_pretrained(pretrained_model, cache_dir=cache_dir)
        self.mlp = nn.Sequential(
            nn.Linear(self.bert.config.hidden_size, 512),
            nn.GELU(),
            nn.Dropout(0.4),
            nn.LayerNorm(512),
            nn.Linear(512, num_labels)
        )
    
    def forward(self, input_ids, attention_mask):
        outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
        pooled_output = outputs.pooler_output
        return self.mlp(pooled_output)

class QuestionClassifier:
    def __init__(self, model_path="bert-base-chinese", use_local=True):
        self.device = torch.device("cpu")  # 使用CPU环境
        
        # 使用本地模型目录
        current_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        self.model_dir = os.path.join(current_dir, "models", "bert_cache", "models--bert-base-chinese", "snapshots")
        # 获取最新的快照目录
        snapshot_dirs = [d for d in os.listdir(self.model_dir) if os.path.isdir(os.path.join(self.model_dir, d))]
        if not snapshot_dirs:
            raise Exception("找不到BERT模型快照目录")
        self.model_dir = os.path.join(self.model_dir, snapshot_dirs[0])
        
        try:
            print("正在加载分类器模型...")
            print(f"使用模型目录: {self.model_dir}")
            self.tokenizer = BertTokenizer.from_pretrained(self.model_dir)
            
            # 加载训练好的模型
            model_path = os.path.join(current_dir, "models", "classify_mode.pth")
            label_path = os.path.join(current_dir, "models", "label_encoder.json")
            
            # 加载标签编码器
            if os.path.exists(label_path):
                with open(label_path, 'r', encoding='utf-8') as f:
                    labels = json.load(f)
                    self.id2label = {i: label for i, label in enumerate(labels)}
                    num_labels = len(labels)
                print(f"成功加载标签编码器，共{num_labels}个类别")
            else:
                print("找不到标签编码器文件，使用默认类别")
                self.id2label = {
                    0: "病虫草害管理",
                    1: "生产质量管理",
                    2: "气候管理",
                    3: "栽培技术管理",
                    4: "小麦品种管理",
                    5: "农机管理",
                    6: "其他"
                }
                num_labels = len(self.id2label)
            
            # 初始化完整的模型
            self.model = QuestionClassifierModel(
                num_labels=num_labels,
                pretrained_model=self.model_dir
            )
            
            # 加载训练好的权重
            if os.path.exists(model_path):
                print(f"加载模型权重: {model_path}")
                state_dict = torch.load(model_path, map_location=self.device)
                self.model.load_state_dict(state_dict)
                print("成功加载训练好的模型权重")
            else:
                print("找不到训练好的模型文件，使用初始化模型")
                
            print("分类器模型加载完成")
        except Exception as e:
            print(f"加载分类器模型失败: {str(e)}")
            raise e
            
        self.model.to(self.device)
        self.model.eval()
        
    def preprocess(self, text):
        """预处理输入文本"""
        inputs = self.tokenizer(
            text,
            padding=True,
            truncation=True,
            max_length=128,
            return_tensors="pt"
        )
        return inputs.to(self.device)
        
    def classify(self, text):
        """对输入问题进行分类"""
        try:
            # 处理增强问题 - 将地块信息作为分类考虑因素
            enhanced_text = text
            
            # 提取地块信息和传感器信息，作为分类的参考
            field_info_match = re.search(r'\[地块信息:\s*(.*?)\]', text)
            if field_info_match:
                # 保留地块信息用于分类
                pass  # 我们保留这些信息以增强分类效果
            else:
                # 如果没有地块信息，使用原始文本
                enhanced_text = text
            
            with torch.no_grad():
                inputs = self.preprocess(enhanced_text)
                logits = self.model(input_ids=inputs['input_ids'], 
                                  attention_mask=inputs['attention_mask'])
                predicted_class = torch.argmax(logits, dim=1).item()
                return self.id2label[predicted_class]
        except Exception as e:
            print(f"分类过程出错: {str(e)}")
            return "其他"  # 发生错误时返回默认类型
            
    def get_confidence(self, text):
        """获取分类的置信度"""
        # 处理增强问题 - 保留地块信息用于获取更准确的置信度
        enhanced_text = text
        
        with torch.no_grad():
            inputs = self.preprocess(enhanced_text)
            logits = self.model(input_ids=inputs['input_ids'], 
                              attention_mask=inputs['attention_mask'])
            probabilities = torch.nn.functional.softmax(logits, dim=1)
            confidence = torch.max(probabilities).item()
            return confidence 