import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.modules.question_classifier import QuestionClassifier
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix
import numpy as np
import time

def test_classifier():
    print("\n" + "="*50)
    print("开始测试问题分类模型...")
    print("="*50 + "\n")
    
    # 初始化分类器
    try:
        start_time = time.time()
        classifier = QuestionClassifier()
        init_time = time.time() - start_time
        print(f"分类器初始化成功，耗时: {init_time:.2f}秒\n")
    except Exception as e:
        print(f"分类器初始化失败: {str(e)}")
        return
    
    # 测试样例
    test_cases = [
        {
            "question": "小麦用多少化肥？",
            "expected": "栽培技术管理"
        },
        {
            "question": "小麦如何种植？",
            "expected": "栽培技术管理"
        },
        {
            "question": "小麦储藏时要注意什么？",
            "expected": "生产质量管理"
        },
        {
            "question": "小麦常见的病虫害有哪些？",
            "expected": "病虫草害管理"
        },
        {
            "question": "小麦什么时候播种最好？",
            "expected": "栽培技术管理"
        },
        {
            "question": "小麦品种有哪些？",
            "expected": "小麦品种管理"
        },
        {
            "question": "小麦生长需要什么气候条件？",
            "expected": "气候管理"
        },
        {
            "question": "小麦收割用什么机器？",
            "expected": "农机管理"
        },
        {
            "question": "小麦赤霉病如何防治？",
            "expected": "病虫草害管理"
        },
        {
            "question": "小麦施肥时间和方法？",
            "expected": "栽培技术管理"
        },
        {
            "question": "小麦产量怎么提高？",
            "expected": "栽培技术管理"
        },
        {
            "question": "小麦种子怎么选择？",
            "expected": "小麦品种管理"
        }
    ]
    
    results = []
    print("开始测试各个问题...")
    print("-" * 50)
    
    total_time = 0
    for i, case in enumerate(test_cases, 1):
        question = case["question"]
        expected = case["expected"]
        
        # 获取预测结果和置信度
        start_time = time.time()
        predicted = classifier.classify(question)
        confidence = classifier.get_confidence(question)
        inference_time = time.time() - start_time
        total_time += inference_time
        
        result = {
            "序号": i,
            "问题": question,
            "预期类别": expected,
            "预测类别": predicted,
            "置信度": round(confidence, 4),
            "是否正确": predicted == expected,
            "推理时间(ms)": round(inference_time * 1000, 2)
        }
        results.append(result)
        
        # 打印单个测试结果
        print(f"\n测试用例 {i}/{len(test_cases)}")
        print(f"问题: {question}")
        print(f"预期类别: {expected}")
        print(f"预测类别: {predicted}")
        print(f"置信度: {confidence:.4f}")
        print(f"推理时间: {inference_time*1000:.2f}ms")
        print(f"预测{'正确' if predicted == expected else '错误'}")
        print("-" * 50)
    
    # 转换为DataFrame以便统计
    df = pd.DataFrame(results)
    
    # 计算统计指标
    print("\n【测试结果统计】")
    print(f"总样本数: {len(test_cases)}")
    
    # 整体准确率
    accuracy = df["是否正确"].mean()
    print(f"整体准确率: {accuracy:.2%}")
    
    # 平均置信度
    avg_confidence = df["置信度"].mean()
    print(f"平均置信度: {avg_confidence:.4f}")
    
    # 平均推理时间
    avg_time = df["推理时间(ms)"].mean()
    print(f"平均推理时间: {avg_time:.2f}ms")
    
    # 按类别统计
    print("\n【各类别统计】")
    category_stats = df.groupby("预期类别").agg({
        "是否正确": ["count", "mean"],
        "置信度": "mean",
        "推理时间(ms)": "mean"
    }).round(4)
    
    category_stats.columns = ["样本数", "准确率", "平均置信度", "平均推理时间(ms)"]
    print(category_stats)
    
    # 混淆矩阵
    print("\n【混淆矩阵】")
    y_true = df["预期类别"].values
    y_pred = df["预测类别"].values
    labels = sorted(list(set(y_true) | set(y_pred)))
    cm = confusion_matrix(y_true, y_pred, labels=labels)
    
    # 打印混淆矩阵
    print("\n真实类别 (行) vs 预测类别 (列):")
    cm_df = pd.DataFrame(cm, index=labels, columns=labels)
    print(cm_df)
    
    # 分类报告
    print("\n【详细分类报告】")
    report = classification_report(y_true, y_pred, labels=labels)
    print(report)
    
    # 保存测试结果
    output_file = "classification_test_results.csv"
    df.to_csv(output_file, index=False, encoding="utf-8-sig")
    print(f"\n测试结果已保存到 {output_file}")
    
    print("\n" + "="*50)
    print(f"测试完成！总耗时: {total_time:.2f}秒")
    print("="*50 + "\n")

if __name__ == "__main__":
    test_classifier() 