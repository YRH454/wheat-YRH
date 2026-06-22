import json
import pandas as pd
from typing import Dict, Optional
import os

class QADatabase:
    def __init__(self, qa_dir: str = "data/processed"):
        """初始化数据库"""
        # 使用绝对路径
        current_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        self.qa_dir = os.path.join(current_dir, "data", "processed")
        self.qa_data = self._load_qa_data()
        
    def _load_qa_data(self) -> list:
        """加载所有CSV文件中的问答数据"""
        qa_data = []
        try:
            # 加载各个分类文件
            csv_files = [f for f in os.listdir(self.qa_dir) if f.endswith('_qa.csv')]
            for file in csv_files:
                if file == 'all_qa.csv':
                    continue
                q_type = file.replace('_qa.csv', '')
                file_path = os.path.join(self.qa_dir, file)
                try:
                    df = pd.read_csv(file_path)
                    # 为每条记录添加类型
                    records = df.to_dict('records')
                    for record in records:
                        record['type'] = q_type
                    qa_data.extend(records)
                    print(f"从 {file} 加载了 {len(records)} 条数据")
                except Exception as e:
                    print(f"加载文件 {file} 失败: {str(e)}")
                    continue
                    
            if not qa_data:
                print("没有找到有效的问答数据文件")
                # 返回一些示例数据
                return [
                    {
                        "question": "小麦什么时候播种最好？",
                        "answer": "小麦播种时间因地区而异。北方地区一般在9月下旬至10月上旬播种，南方地区可在10月中下旬播种。选择播种时间要考虑当地气候条件，确保小麦在冬前能够形成3-4片叶。",
                        "type": "栽培技术管理"
                    },
                    {
                        "question": "小麦常见的病虫害有哪些？",
                        "answer": "小麦常见病虫害包括：1. 病害：锈病、白粉病、纹枯病等；2. 虫害：蚜虫、红蜘蛛、吸浆虫等。及时发现和防治对于保证产量很重要。",
                        "type": "病虫草害管理"
                    }
                ]
                
            print(f"成功加载 {len(qa_data)} 条问答数据")
            return qa_data
            
        except Exception as e:
            print(f"加载问答数据失败: {str(e)}")
            return []
        
    def get_answer(self, qa_pair: Optional[Dict]) -> str:
        """获取答案"""
        if qa_pair is None:
            return "抱歉，我没有找到相关的答案。"
        return qa_pair.get('answer', "抱歉，我没有找到相关的答案。")
        
    def add_qa_pair(self, question: str, answer: str, question_type: str) -> bool:
        """添加新的问答对"""
        try:
            qa_pair = {
                "question": question,
                "answer": answer,
                "type": question_type
            }
            self.qa_data.append(qa_pair)
            return True
        except Exception as e:
            print(f"添加问答对失败: {str(e)}")
            return False
            
    def update_qa_pair(self, index: int, question: str = None, 
                      answer: str = None, question_type: str = None) -> bool:
        """更新问答对"""
        try:
            if 0 <= index < len(self.qa_data):
                if question:
                    self.qa_data[index]['question'] = question
                if answer:
                    self.qa_data[index]['answer'] = answer
                if question_type:
                    self.qa_data[index]['type'] = question_type
                return True
        except Exception as e:
            print(f"更新问答对失败: {str(e)}")
        return False
        
    def delete_qa_pair(self, index: int) -> bool:
        """删除问答对"""
        try:
            if 0 <= index < len(self.qa_data):
                self.qa_data.pop(index)
                return True
        except Exception as e:
            print(f"删除问答对失败: {str(e)}")
        return False 