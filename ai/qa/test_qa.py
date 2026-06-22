import requests
import json
import time

def test_qa_with_llm(question):
    try:
        print(f"\n问题: {question}")
        print("-" * 50)
        
        # 记录开始时间
        start_time = time.time()
        
        # 调用问答接口
        response = requests.post(
            'http://localhost:8000/api/qa',
            json={'question': question, 'use_llm': True}
        )
        result = response.json()
        
        # 计算总耗时
        total_time = time.time() - start_time
        
        # 打印结果
        if 'error' in result:
            print(f"错误: {result['error']}")
            return
            
        print(f"问题类型: {result.get('question_type', '-')}")
        print(f"置信度: {result.get('confidence', 0):.4f}")
        print(f"是否经过LLM优化: {result.get('is_enhanced', False)}")
        
        # 打印召回信息
        if 'retrieval_info' in result:
            info = result['retrieval_info']
            print("\n【召回信息】")
            print(f"召回数量: {info.get('candidates_count', 0)} 条")
            print(f"召回耗时: {info.get('retrieval_time', 0):.2f} ms")
            print(f"重排耗时: {info.get('rerank_time', 0):.2f} ms")
            
            # 打印相似度分布
            if 'similarity_range' in info:
                min_sim, max_sim = info['similarity_range']
                print(f"相似度范围: {min_sim:.4f} - {max_sim:.4f}")
        
        if result.get('thinking'):
            print("\n思考过程:")
            print(result['thinking'])
            
        print("\n答案:")
        print(result.get('answer', '未找到答案'))
        
        print(f"\n总耗时: {total_time:.2f} 秒")
        print("=" * 50 + "\n")
        
    except Exception as e:
        print(f'请求失败: {str(e)}')

# 测试问题
questions = [
    "你好？"
]

if __name__ == "__main__":
    print("开始测试LLM增强功能...")
    print("=" * 50)
    
    total_start = time.time()
    for i, question in enumerate(questions, 1):
        print(f"\n测试用例 {i}/{len(questions)}")
        test_qa_with_llm(question)
        
    total_time = time.time() - total_start
    print(f"测试完成！总耗时: {total_time:.2f} 秒") 