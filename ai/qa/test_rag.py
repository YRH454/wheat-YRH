import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.modules.question_classifier import QuestionClassifier
from src.modules.semantic_matcher import SemanticMatcher
from src.modules.database import QADatabase
import pandas as pd
import numpy as np
from typing import List, Dict
import time
from tqdm import tqdm

def load_test_data():
    """加载测试数据"""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(current_dir, "data", "processed")
    
    # 加载所有分类的测试数据
    test_data = []
    for file in os.listdir(data_dir):
        if file.endswith('_qa.csv') and file != 'all_qa.csv':
            q_type = file.replace('_qa.csv', '')
            file_path = os.path.join(data_dir, file)
            try:
                df = pd.read_csv(file_path)
                # 随机选择20%的数据作为测试集
                test_size = int(len(df) * 0.2)
                test_df = df.sample(n=test_size, random_state=42)
                for _, row in test_df.iterrows():
                    test_data.append({
                        'question': row['question'],
                        'answer': row['answer'],
                        'type': q_type
                    })
            except Exception as e:
                print(f"加载文件 {file} 失败: {str(e)}")
                continue
    
    return test_data

def evaluate_recall(test_data: List[Dict], semantic_matcher: SemanticMatcher, 
                   question_classifier: QuestionClassifier, top_k: int = 5):
    """评估召回率"""
    results = []
    
    print("\n开始评估RAG系统...")
    print(f"测试数据量: {len(test_data)}")
    print(f"Top-K: {top_k}")
    print("-" * 50)
    
    for i, test_case in enumerate(tqdm(test_data, desc="测试进度")):
        question = test_case['question']
        expected_answer = test_case['answer']
        expected_type = test_case['type']
        
        # 1. 问题分类
        predicted_type = question_classifier.classify(question)
        classification_correct = predicted_type == expected_type
        
        # 2. 语义检索
        candidates = semantic_matcher.retrieve_candidates(
            query=question,
            question_type=predicted_type,
            confidence=question_classifier.get_confidence(question),
            top_k=top_k
        )
        
        # 3. 计算召回率
        found = False
        for candidate in candidates:
            if candidate['answer'] == expected_answer:
                found = True
                break
        
        # 4. 记录结果
        result = {
            '序号': i + 1,
            '问题': question,
            '预期类型': expected_type,
            '预测类型': predicted_type,
            '分类正确': classification_correct,
            '召回成功': found,
            '候选数量': len(candidates),
            'Top-K': top_k
        }
        results.append(result)
        
        # 每100个样本打印一次统计信息
        if (i + 1) % 100 == 0:
            current_results = pd.DataFrame(results)
            print(f"\n当前统计 (样本数: {i+1}):")
            print(f"分类准确率: {current_results['分类正确'].mean():.4f}")
            print(f"召回率: {current_results['召回成功'].mean():.4f}")
            print(f"平均候选数量: {current_results['候选数量'].mean():.2f}")
            print("-" * 50)
    
    # 计算总体统计信息
    df_results = pd.DataFrame(results)
    
    print("\n【最终评估结果】")
    print(f"总样本数: {len(test_data)}")
    print(f"分类准确率: {df_results['分类正确'].mean():.4f}")
    print(f"召回率: {df_results['召回成功'].mean():.4f}")
    print(f"平均候选数量: {df_results['候选数量'].mean():.2f}")
    
    # 按问题类型统计
    print("\n【各类型统计】")
    type_stats = df_results.groupby('预期类型').agg({
        '分类正确': 'mean',
        '召回成功': 'mean',
        '候选数量': 'mean'
    }).round(4)
    print(type_stats)
    
    # 保存详细结果
    output_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "logs")
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, f"rag_evaluation_{time.strftime('%Y%m%d_%H%M%S')}.csv")
    df_results.to_csv(output_file, index=False, encoding='utf-8')
    print(f"\n详细结果已保存到: {output_file}")

def main():
    try:
        print("正在初始化系统...")
        
        # 初始化分类器
        question_classifier = QuestionClassifier(use_local=True)
        print("分类器初始化完成")
        
        # 初始化语义匹配器
        semantic_matcher = SemanticMatcher(use_local=True)
        print("语义匹配器初始化完成")
        
        # 加载测试数据
        test_data = load_test_data()
        print(f"加载了 {len(test_data)} 条测试数据")
        
        # 评估系统
        evaluate_recall(test_data, semantic_matcher, question_classifier)
        
    except Exception as e:
        print(f"测试过程中出错: {str(e)}")
        raise e

if __name__ == "__main__":
    main() 