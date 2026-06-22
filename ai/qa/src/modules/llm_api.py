import requests
import json
from typing import List, Dict, Optional, Tuple
import time
import logging
import os
from datetime import datetime
import re
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

class DeepSeekAPI:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.model = "deepseek-v4-pro"
        self.base_url = "https://api.deepseek.com/v1"
        
        # 设置重试策略
        self.session = requests.Session()
        retries = Retry(
            total=3,  # 最多重试3次
            backoff_factor=1,  # 重试间隔时间
            status_forcelist=[408, 429, 500, 502, 503, 504],  # 需要重试的HTTP状态码
            allowed_methods=["POST"]  # 允许重试的请求方法
        )
        self.session.mount('https://', HTTPAdapter(max_retries=retries))
        
        # 设置日志
        self._setup_logging()
        
        # 优化系统提示词
        self.system_prompt = """你是一位专业的小麦种植专家，请严格基于提供的参考信息回答用户问题。在回答时请遵循以下原则：

1. 信息准确性：
   - 严格遵循参考信息中的数据和标准
   - 保持数值的精确性和完整性
   - 确保引用的数值包含单位说明
   - 不要随意更改或简化数值

2. 专业性：
   - 使用准确的专业术语
   - 提供科学的解释说明
   - 保持严谨的表述方式
   - 突出技术要点和关键参数

3. 内容完整性：
   - 完整引用参考资料中的关键信息
   - 详细说明操作步骤和参数
   - 明确标注适用条件和限制
   - 必要时提供补充说明

4. 结构清晰：
   - 采用规范的层级结构
   - 按照逻辑顺序展开说明
   - 重点突出关键数据
   - 分类列举具体要点

5. 实用指导：
   - 提供具体的操作指南
   - 说明注意事项和要点
   - 解释原理和依据
   - 预防可能的问题

请记住：
1. 严格依据参考资料回答问题
2. 保持专业性和准确性
3. 完整保留所有关键数值
4. 如有数值冲突需说明原因
5. 未提供的信息要明确指出"""

    def _setup_logging(self):
        """设置日志记录"""
        # 创建logs目录
        log_dir = "logs"
        os.makedirs(log_dir, exist_ok=True)
        
        # 获取当前日期作为日志文件名
        current_date = datetime.now().strftime("%Y%m%d")
        log_file = os.path.join(log_dir, f"qa_system_{current_date}.log")
        
        # 配置日志格式
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s [%(levelname)s] %(message)s',
            handlers=[
                logging.FileHandler(log_file, encoding='utf-8'),
                logging.StreamHandler()
            ]
        )
        self.logger = logging.getLogger(__name__)

    def _create_headers(self) -> Dict:
        """创建请求头"""
        return {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}"
        }
        
    def _count_chars(self, text: str) -> int:
        """计算文本的字符数量"""
        return len(text)
        
    def _log_api_request(self, url: str, headers: Dict, payload: Dict):
        """记录API请求信息"""
        self.logger.info("\n【API请求详情】")
        self.logger.info(f"请求URL: {url}")
        self.logger.info("请求头:")
        for key, value in headers.items():
            if key.lower() == "authorization":
                self.logger.info(f"  {key}: Bearer ****")  # 隐藏API密钥
            else:
                self.logger.info(f"  {key}: {value}")
        self.logger.info("请求体:")
        self.logger.info(json.dumps(payload, ensure_ascii=False, indent=2))

    def _log_api_response(self, response, elapsed_time: float):
        """记录API响应信息"""
        self.logger.info("\n【API响应详情】")
        self.logger.info(f"状态码: {response.status_code}")
        self.logger.info(f"响应时间: {elapsed_time:.2f}秒")
        self.logger.info("响应头:")
        for key, value in response.headers.items():
            self.logger.info(f"  {key}: {value}")
        self.logger.info("响应体:")
        try:
            response_json = response.json()
            self.logger.info(json.dumps(response_json, ensure_ascii=False, indent=2))
        except:
            self.logger.info(response.text)

    def generate_answer(self, 
                       question: str,
                       context: Optional[str] = None,
                       max_tokens: int = 1000,
                       temperature: float = 0.2) -> str:
        """生成答案"""
        try:
            # 处理增强问题 - 分离实际问题和地块/传感器信息
            cleaned_question = question
            context_info = ""
            
            # 检查是否包含地块信息
            field_info_match = re.search(r'\[地块信息:\s*(.*?)\]', question)
            if field_info_match:
                field_info = field_info_match.group(1)
                context_info += f"地块信息: {field_info}\n"
                # 从问题中移除地块信息标记，保持原始问题干净
                cleaned_question = re.sub(r'\s*\[地块信息:\s*.*?\]', '', cleaned_question)
                
            # 检查是否包含传感器信息
            sensor_info_match = re.search(r'\[传感器信息:\s*(.*?)\]', question)
            if sensor_info_match:
                sensor_info = sensor_info_match.group(1)
                context_info += f"传感器信息: {sensor_info}\n"
                # 从问题中移除传感器信息标记
                cleaned_question = re.sub(r'\s*\[传感器信息:\s*.*?\]', '', cleaned_question)
                
            # 检查是否包含数据趋势信息
            trend_info_match = re.search(r'\[数据趋势:\s*(.*?)\]', cleaned_question)
            if trend_info_match:
                trend_info = trend_info_match.group(1)
                context_info += f"数据趋势: {trend_info}\n"
                # 从问题中移除数据趋势标记
                cleaned_question = re.sub(r'\s*\[数据趋势:\s*.*?\]', '', cleaned_question)
            
            # 组合上下文信息
            full_context = ""
            if context_info:
                full_context += context_info
            if context:
                if full_context:
                    full_context += "\n"
                full_context += context
                
            # 简化用户提示
            user_content = f"问题：{cleaned_question}"
            if full_context:
                user_content += f"\n\n上下文信息：\n{full_context}"
                
            # 计算输入字符数
            system_chars = self._count_chars(self.system_prompt)
            user_chars = self._count_chars(user_content)
            total_input_chars = system_chars + user_chars
            
            self.logger.info("\n【字符统计】")
            self.logger.info(f"系统提示字符数: {system_chars}")
            self.logger.info(f"用户输入字符数: {user_chars}")
            self.logger.info(f"总输入字符数: {total_input_chars}")
            
            # 调用 ARK API
            url = f"{self.base_url}/chat/completions"
            headers = self._create_headers()
            payload = {
                "model": self.model,
                "messages": [
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": user_content}
                ],
                "max_new_tokens": max_tokens,
                "temperature": temperature,
                "top_p": 0.6,
                "top_k": 15
            }
            
            # 记录请求信息
            self._log_api_request(url, headers, payload)
            
            # 发送请求并记录时间
            start_time = time.time()
            response = self.session.post(
                url,
                headers=headers,
                json=payload,
                timeout=(10, 60)  # (连接超时, 读取超时)
            )
            elapsed_time = time.time() - start_time
            
            # 记录响应信息
            self._log_api_response(response, elapsed_time)
            
            if response.status_code != 200:
                raise Exception(f"API调用失败: {response.status_code} - {response.text}")
                
            result = response.json()
            content = result['choices'][0]['message']['content']
            
            # 计算输出字符数
            output_chars = self._count_chars(content)
            self.logger.info(f"输出字符数: {output_chars}")
            self.logger.info(f"总字符消耗: {total_input_chars + output_chars}")
            
            return content
                
        except requests.Timeout as e:
            error_msg = f"API请求超时 (已重试): {str(e)}"
            self.logger.error(error_msg)
            return f"生成答案时出错: {error_msg}"
        except requests.RequestException as e:
            error_msg = f"API请求异常 (已重试): {str(e)}"
            self.logger.error(error_msg)
            return f"生成答案时出错: {error_msg}"
        except Exception as e:
            self.logger.error(f"调用ARK API失败: {str(e)}")
            return f"生成答案时出错: {str(e)}"
            
    def enhance_answer(self, 
                      question: str, 
                      original_answer: str,
                      similar_qa_pairs: Optional[List[Dict]] = None,
                      max_tokens: int = 1000,
                      context: Optional[str] = None) -> str:
        """优化已有答案"""
        start_time = time.time()
        self.logger.info(f"\n{'='*50}\n问题处理开始\n{'='*50}")
        self.logger.info(f"问题: {question}")
        
        try:
            # 处理增强问题 - 分离实际问题和地块/传感器信息
            cleaned_question = question
            context_info = ""
            
            # 检查是否包含地块信息
            field_info_match = re.search(r'\[地块信息:\s*(.*?)\]', question)
            if field_info_match:
                field_info = field_info_match.group(1)
                context_info += f"地块信息: {field_info}\n"
                # 从问题中移除地块信息标记，保持原始问题干净
                cleaned_question = re.sub(r'\s*\[地块信息:\s*.*?\]', '', cleaned_question)
                
            # 检查是否包含传感器信息
            sensor_info_match = re.search(r'\[传感器信息:\s*(.*?)\]', question)
            if sensor_info_match:
                sensor_info = sensor_info_match.group(1)
                context_info += f"传感器信息: {sensor_info}\n"
                # 从问题中移除传感器信息标记
                cleaned_question = re.sub(r'\s*\[传感器信息:\s*.*?\]', '', cleaned_question)
                
            # 检查是否包含数据趋势信息
            trend_info_match = re.search(r'\[数据趋势:\s*(.*?)\]', cleaned_question)
            if trend_info_match:
                trend_info = trend_info_match.group(1)
                context_info += f"数据趋势: {trend_info}\n"
                # 从问题中移除数据趋势标记
                cleaned_question = re.sub(r'\s*\[数据趋势:\s*.*?\]', '', cleaned_question)
            
            # 记录清理后的问题
            self.logger.info(f"清理后的问题: {cleaned_question}")
            if context_info:
                self.logger.info(f"提取的上下文信息:\n{context_info}")
                
            # 完整的用户上下文信息
            full_context = ""
            if context_info:
                full_context += context_info + "\n"
            if context:
                full_context += context
                
            # 记录召回信息
            self.logger.info("\n【召回信息】")
            self.logger.info(f"原始答案长度: {len(original_answer)} 字符")
            
            # 构建用户提示
            user_content = f"问题：{cleaned_question}\n\n"
            
            # 添加上下文信息（如果有）
            if full_context:
                user_content += f"上下文信息：\n{full_context}\n\n"
            
            user_content += "参考资料：\n"
            
            # 1. 添加原始答案
            user_content += f"1. {original_answer}\n\n"
            
            # 2. 处理相似问答对
            if similar_qa_pairs:
                self.logger.info(f"相似问答数量: {len(similar_qa_pairs)}")
                # 记录相似问答的相似度分布
                similarities = [qa.get('similarity', 0) for qa in similar_qa_pairs]
                if similarities:
                    self.logger.info(f"相似度范围: {min(similarities):.4f} - {max(similarities):.4f}")
                    self.logger.info(f"平均相似度: {sum(similarities)/len(similarities):.4f}")
                
                # 按相似度排序
                sorted_qa_pairs = sorted(similar_qa_pairs, 
                                      key=lambda x: x.get('similarity', 0), 
                                      reverse=True)
                
                # 使用相似度较高的答案（阈值降低到0.5）
                high_quality_pairs = [qa for qa in sorted_qa_pairs if qa.get('similarity', 0) >= 0.5]
                
                # 添加高质量的参考答案（最多5个）
                for i, qa in enumerate(high_quality_pairs[:5], 2):
                    user_content += f"{i}. {qa['answer']}\n\n"
                    self.logger.info(f"参考答案 {i-1}: 相似度 {qa.get('similarity', 0):.4f}, 长度 {len(qa['answer'])}")
            
            # 计算输入字符数
            system_chars = self._count_chars(self.system_prompt)
            user_chars = self._count_chars(user_content)
            total_input_chars = system_chars + user_chars
            
            # 记录API请求信息
            self.logger.info("\n【API请求信息】")
            self.logger.info(f"模型: {self.model}")
            self.logger.info(f"最大tokens: {max_tokens}")
            self.logger.info(f"参考信息总长度: {len(user_content)} 字符")
            
            self.logger.info("\n【字符统计】")
            self.logger.info(f"系统提示字符数: {system_chars}")
            self.logger.info(f"用户输入字符数: {user_chars}")
            self.logger.info(f"总输入字符数: {total_input_chars}")
            
            # 调用 ARK API
            url = f"{self.base_url}/chat/completions"
            headers = self._create_headers()
            payload = {
                "model": self.model,
                "messages": [
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": user_content}
                ],
                "max_new_tokens": max_tokens,
                "temperature": 0.2,
                "top_p": 0.6,
                "top_k": 15
            }
            
            # 记录请求信息
            self._log_api_request(url, headers, payload)
            
            # 发送请求并记录时间
            api_start_time = time.time()
            response = self.session.post(
                url,
                headers=headers,
                json=payload,
                timeout=(10, 60)  # (连接超时, 读取超时)
            )
            elapsed_time = time.time() - api_start_time
            
            # 记录响应信息
            self._log_api_response(response, elapsed_time)
            
            if response.status_code != 200:
                raise Exception(f"API调用失败: {response.status_code} - {response.text}")
                
            result = response.json()
            content = result['choices'][0]['message']['content']
            
            api_time = time.time() - api_start_time
            self.logger.info(f"API响应时间: {api_time:.2f}秒")
            
            # 计算输出字符数
            output_chars = self._count_chars(content)
            
            # 记录响应信息
            self.logger.info("\n【响应信息】")
            self.logger.info(f"原始响应长度: {len(content)} 字符")
            self.logger.info(f"输出字符数: {output_chars}")
            self.logger.info(f"总字符消耗: {total_input_chars + output_chars}")
            
            # 清理答案格式
            content = self._clean_answer(content)
            self.logger.info(f"格式化后长度: {len(content)} 字符")
            
            return content
                
        except requests.Timeout as e:
            error_msg = f"API请求超时 (已重试): {str(e)}"
            self.logger.error(error_msg)
            return self._clean_answer(original_answer)
        except requests.RequestException as e:
            error_msg = f"API请求异常 (已重试): {str(e)}"
            self.logger.error(error_msg)
            return self._clean_answer(original_answer)
        except Exception as e:
            self.logger.error(f"调用ARK API失败: {str(e)}")
            return self._clean_answer(original_answer)
        finally:
            total_time = time.time() - start_time
            self.logger.info(f"\n总处理时间: {total_time:.2f}秒")
            self.logger.info(f"\n{'='*50}\n问题处理结束\n{'='*50}\n")
            
    def _extract_key_sentences(self, text: str, max_sentences: int = 5) -> List[str]:
        """提取文本中的关键句子"""
        # 分句
        sentences = [s.strip() for s in re.split('[。！？.!?]', text) if s.strip()]
        
        if not sentences:
            return [text]
            
        if len(sentences) <= max_sentences:
            return sentences
            
        # 简单的关键句提取策略：
        # 1. 保留第一句（通常是主题句）
        # 2. 保留包含数字的句子（通常包含重要信息）
        # 3. 保留较短的句子（通常是关键结论）
        key_sentences = [sentences[0]]  # 保留第一句
        
        # 找出包含数字的句子
        number_sentences = [s for s in sentences[1:] if re.search(r'\d', s)]
        
        # 按长度排序，优先选择较短的句子
        other_sentences = sorted(
            [s for s in sentences[1:] if s not in number_sentences],
            key=len
        )
        
        # 组合句子，确保总数不超过max_sentences
        remaining = max_sentences - len(key_sentences)
        if remaining > 0:
            # 优先添加包含数字的句子
            key_sentences.extend(number_sentences[:remaining])
            remaining = max_sentences - len(key_sentences)
            
        if remaining > 0:
            # 添加其他较短的句子
            key_sentences.extend(other_sentences[:remaining])
        
        return key_sentences

    def _clean_answer(self, text: str) -> str:
        """清理和格式化答案"""
        # 标准化标点符号
        text = text.replace('：', ':').replace('，', ',')
        text = text.replace('。', '.').replace('"', '"').replace('"', '"')
        text = text.replace('(', '（').replace(')', '）')
        text = text.replace('【', '').replace('】', '')  # 去除【】符号
        text = text.replace('####', '')  # 去除markdown标题
        
        # 分行处理
        lines = []
        for line in text.split('\n'):
            line = line.strip()
            if line:
                # 标准化列表标记
                if line.startswith('•') or line.startswith('*') or line.startswith('■'):
                    line = '- ' + line[1:].strip()
                # 标准化数字列表
                elif line[0].isdigit() and any(line.startswith(f"{i}.") for i in range(1, 10)):
                    num, rest = line.split('.', 1)
                    line = f"{num}." + rest.strip()
                lines.append(line)
        
        # 重新组织文本
        result = []
        current_section = []
        in_list_item = False
        
        for i, line in enumerate(lines):
            # 数字列表项处理
            if line[0].isdigit() and '.' in line[:3]:
                if current_section:
                    result.extend(current_section)
                    current_section = []
                result.append(line)
                in_list_item = True
            # 短横线列表项处理
            elif line.startswith('- '):
                if not in_list_item:
                    current_section = []
                line = '  ' + line  # 添加2个空格的缩进
                current_section.append(line)
                in_list_item = True
            # 普通段落处理
            else:
                if current_section:
                    result.extend(current_section)
                    current_section = []
                if not line.strip():  # 空行
                    continue
                result.append(line)
                in_list_item = False
        
        # 添加最后一个部分
        if current_section:
            result.extend(current_section)
        
        # 合并文本
        text = '\n'.join(result)
        
        # 清理多余空格和空行
        text = text.replace(' \n', '\n').replace('\n ', '\n')
        text = text.replace('\n\n', '\n')  # 将两个换行替换为一个
            
        return text.strip()