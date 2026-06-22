import re
import os
import csv
from pymongo import MongoClient

def connect_mongodb():
    """
    连接MongoDB数据库
    """
    try:
        # 连接MongoDB
        client = MongoClient('mongodb://localhost:27017/')
        # 选择数据库
        db = client['wheat']
        print("MongoDB连接成功！")
        return db
    except Exception as e:
        print(f"MongoDB连接失败：{str(e)}")
        return None

def get_collection_name(filename):
    """
    根据文件名生成集合名
    """
    # 移除.txt后缀，并将文件名转换为集合名
    collection_name = filename.replace('.txt', '').replace('-', '_')
    return collection_name

def clean_text(text):
    """
    清理文本：
    1. 去除行首尾空格
    2. 将多个连续空格替换为单个空格
    3. 保留段落之间的换行
    """
    # 去除行首尾空格
    text = text.strip()
    # 将多个连续空格替换为单个空格
    text = re.sub(r'\s+', ' ', text)
    return text

def merge_answers(answers):
    """
    合并多个答案，如果答案不同则用分隔符连接
    """
    # 去重并保持顺序
    unique_answers = []
    for answer in answers:
        if answer not in unique_answers:
            unique_answers.append(answer)
    
    # 如果只有一个答案，直接返回
    if len(unique_answers) == 1:
        return unique_answers[0]
    
    # 如果有多个不同的答案，用分隔符连接
    return "\n\n答案2：\n".join(unique_answers)

def process_qa_file(input_file, output_file, start_id, db=None, collection_name=None):
    """
    处理输入文件，将内容转换为CSV格式并存储到MongoDB
    列名: ID,question,answer
    """
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 使用字典存储问答对，键为问题，值为答案列表
        qa_dict = {}
        
        # 使用正则表达式匹配问答对（处理包含制表符或多个空格的情况）
        pattern = r'([^？\n]+[？?])\s*[\t\s]*([^\n]+(?:\n(?!.*[？?])[^\n]+)*)'
        matches = re.finditer(pattern, content)
        
        for match in matches:
            question = match.group(1)
            answer = match.group(2)
            
            # 清理问题和答案文本
            clean_question = clean_text(question)
            clean_answer = clean_text(answer)
            
            # 只有当问题和答案都不为空时才处理
            if clean_question and clean_answer:
                # 如果问题已存在，将答案添加到列表中
                if clean_question in qa_dict:
                    qa_dict[clean_question].append(clean_answer)
                else:
                    qa_dict[clean_question] = [clean_answer]
        
        # 将字典转换为列表，并合并相同问题的答案
        qa_pairs = []
        for question, answers in qa_dict.items():
            merged_answer = merge_answers(answers)
            qa_pairs.append({
                'question': question,
                'answer': merged_answer
            })
        
        # 写入CSV格式内容
        with open(output_file, 'w', encoding='utf-8', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=['ID', 'question', 'answer'])
            writer.writeheader()
            
            for idx, qa in enumerate(qa_pairs):
                # 生成ID：从start_id开始的连续数字
                qa_id = start_id + idx
                qa_data = {
                    'ID': f"{qa_id:06d}",
                    'question': qa['question'],
                    'answer': qa['answer']
                }
                writer.writerow(qa_data)
                
                # 存储到MongoDB
                if db is not None and collection_name is not None:
                    try:
                        collection = db[collection_name]
                        collection.insert_one(qa_data)
                    except Exception as e:
                        print(f"MongoDB存储失败：{str(e)}")
        
        return len(qa_pairs)
    except Exception as e:
        print(f"处理文件 {input_file} 时发生错误：{str(e)}")
        return 0

def process_all_files(input_dir, output_dir):
    """
    处理指定目录下的所有txt文件，并生成CSV文件，同时存储到MongoDB的不同集合中
    """
    # 连接MongoDB
    db = connect_mongodb()
    
    # 确保输出目录存在
    os.makedirs(output_dir, exist_ok=True)
    
    # 获取所有txt文件并按名称排序
    txt_files = sorted([f for f in os.listdir(input_dir) if f.endswith('.txt')])
    print(f"\n找到以下文件需要处理：")
    for f in txt_files:
        print(f"- {f}")
    print("")
    
    total_qa_pairs = 0
    current_id = 1  # ID从1开始
    
    # 创建一个总的CSV文件
    all_qa_file = os.path.join(output_dir, 'all_qa.csv')
    with open(all_qa_file, 'w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=['ID', 'question', 'answer'])
        writer.writeheader()
    
    # 处理每个文件
    for txt_file in txt_files:
        print(f"\n开始处理文件：{txt_file}")
        input_path = os.path.join(input_dir, txt_file)
        output_path = os.path.join(output_dir, txt_file.replace('.txt', '_qa.csv'))
        
        # 获取集合名
        collection_name = get_collection_name(txt_file)
        
        # 如果成功连接到MongoDB，清空对应集合的已有数据
        if db is not None:
            try:
                db[collection_name].delete_many({})
                print(f"已清空MongoDB集合：{collection_name}")
            except Exception as e:
                print(f"清空集合 {collection_name} 失败：{str(e)}")
        
        # 处理文件并获取问答对数量
        qa_count = process_qa_file(input_path, output_path, current_id, db, collection_name)
        
        if qa_count > 0:
            total_qa_pairs += qa_count
            print(f"处理完成，共提取 {qa_count} 个问答对（ID: {current_id:06d} - {(current_id + qa_count - 1):06d}）")
            print(f"数据已存储到MongoDB集合：{collection_name}")
            print(f"CSV文件已保存到：{output_path}")
            
            # 将当前文件的内容追加到总的CSV文件中
            with open(output_path, 'r', encoding='utf-8', newline='') as src, \
                 open(all_qa_file, 'a', encoding='utf-8', newline='') as dst:
                next(src)  # 跳过源文件的标题行
                dst.write(src.read())
        else:
            print(f"处理失败或未提取到问答对")
        
        # 更新下一个文件的起始ID
        current_id += qa_count
    
    return total_qa_pairs

if __name__ == "__main__":
    input_dir = "data/raw"
    output_dir = "data/processed"
    
    # 处理所有文件
    total_pairs = process_all_files(input_dir, output_dir)
    print(f"\n所有文件处理完成！总共处理了 {total_pairs} 个问答对") 