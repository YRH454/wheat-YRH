import torch
from transformers import BertTokenizer, BertModel
import faiss
import numpy as np
from typing import List, Tuple
from .database import QADatabase
import os
import hashlib
import pickle
import time
import re  # 添加re模块用于解析增强问题

class SemanticMatcher:
    def __init__(self, 
                 model_path="bert-base-chinese",
                 qa_dir="data/processed",
                 use_local=True):
        # 初始化BERT模型
        self.device = torch.device("cpu")
        
        # 缓存配置
        self.vector_cache = {}
        self.cache_size_limit = 10000  # 最大缓存条数
        self.batch_size = 32  # 批处理大小
        
        # 问题类型特定的配置
        self.similarity_thresholds = {
            "生产质量管理": 0.5,
            "病虫草害管理": 0.6,
            "栽培技术管理": 0.6,
            "小麦品种管理": 0.5,
            "农机管理": 0.4
        }
        
        self.feature_weights = {
            "生产质量管理": (0.6, 0.15, 0.15, 0.1),
            "病虫草害管理": (0.5, 0.2, 0.2, 0.1),
            "栽培技术管理": (0.5, 0.2, 0.2, 0.1),
            "小麦品种管理": (0.5, 0.2, 0.2, 0.1),
            "农机管理": (0.4, 0.3, 0.2, 0.1)
        }
        
        # 使用本地模型目录
        current_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        self.model_dir = os.path.join(current_dir, "models", "bert_cache", "models--bert-base-chinese", "snapshots")
        
        try:
            # 获取最新的快照目录
            snapshot_dirs = [d for d in os.listdir(self.model_dir) if os.path.isdir(os.path.join(self.model_dir, d))]
            if not snapshot_dirs:
                raise Exception("找不到BERT模型快照目录")
            self.model_dir = os.path.join(self.model_dir, snapshot_dirs[0])
            
            print("正在加载BERT模型...")
            print(f"使用模型目录: {self.model_dir}")
            
            # 使用缓存加载模型
            cache_dir = os.path.join(current_dir, "models", "bert_cache")
            self.tokenizer = BertTokenizer.from_pretrained(
                self.model_dir if os.path.exists(self.model_dir) else "bert-base-chinese",
                cache_dir=cache_dir,
                local_files_only=False  # 允许自动下载模型
            )
            self.model = BertModel.from_pretrained(
                self.model_dir if os.path.exists(self.model_dir) else "bert-base-chinese",
                cache_dir=cache_dir,
                local_files_only=False  # 允许自动下载模型
            )
            print("BERT模型加载完成")
            
            # 将模型移动到指定设备并设置为评估模式
            self.model.to(self.device)
            self.model.eval()
            
            # 预热模型
            print("预热模型...")
            self._warmup_model()
            
        except Exception as e:
            print(f"加载BERT模型失败: {str(e)}")
            raise e
            
        # 加载问答数据
        print("正在加载问答数据...")
        db = QADatabase()
        self.qa_data = db.qa_data
        print(f"加载了 {len(self.qa_data)} 条问答数据")
        
        # 创建或加载FAISS索引
        print("正在处理FAISS索引...")
        self.index_dir = os.path.join(current_dir, "models", "faiss_index")
        os.makedirs(self.index_dir, exist_ok=True)
        self.index_path = os.path.join(self.index_dir, "qa_index.faiss")
        self.index_meta_path = os.path.join(self.index_dir, "qa_index_meta.pkl")
        
        if self._should_rebuild_index():
            print("需要重建索引...")
            self.index = self._create_index()
            self._save_index()
        else:
            print("加载已有索引...")
            self.index = self._load_index()
        
        # 问题类型到索引的映射
        self.type2index = {}
        for i, qa in enumerate(self.qa_data):
            q_type = qa['type']
            if q_type not in self.type2index:
                self.type2index[q_type] = []
            self.type2index[q_type].append(i)
        print("系统初始化完成")
        
        # 添加问题类型关系映射
        self.type_relations = {
            "栽培技术管理": ["小麦品种管理", "农机管理", "气候管理"],
            "病虫草害管理": ["栽培技术管理", "气候管理"],
            "生产质量管理": ["栽培技术管理", "农机管理"],
            "小麦品种管理": ["栽培技术管理", "病虫草害管理"],
            "农机管理": ["栽培技术管理", "生产质量管理"],
            "气候管理": ["栽培技术管理", "病虫草害管理"],
            "其他": ["栽培技术管理"]
        }
        
        # 添加相似度阈值配置
        self.similarity_thresholds = {
            "栽培技术管理": 0.7,
            "病虫草害管理": 0.65,
            "生产质量管理": 0.65,
            "小麦品种管理": 0.65,
            "农机管理": 0.65,
            "气候管理": 0.65,
            "其他": 0.6
        }
    
    def _calculate_data_hash(self):
        """计算问答数据的哈希值"""
        data_str = str(sorted([
            (qa['question'], qa['answer'], qa['type']) 
            for qa in self.qa_data
        ]))
        return hashlib.md5(data_str.encode()).hexdigest()
    
    def _should_rebuild_index(self):
        """判断是否需要重建索引"""
        if not os.path.exists(self.index_path) or not os.path.exists(self.index_meta_path):
            return True
            
        try:
            with open(self.index_meta_path, 'rb') as f:
                meta = pickle.load(f)
            current_hash = self._calculate_data_hash()
            return meta['data_hash'] != current_hash
        except Exception:
            return True
    
    def _save_index(self):
        """保存索引和元数据"""
        print("保存索引...")
        faiss.write_index(self.index, self.index_path)
        
        meta = {
            'data_hash': self._calculate_data_hash(),
            'data_size': len(self.qa_data),
            'dimension': self.model.config.hidden_size
        }
        
        with open(self.index_meta_path, 'wb') as f:
            pickle.dump(meta, f)
        print("索引保存完成")
    
    def _load_index(self):
        """加载已有索引"""
        try:
            print(f"从 {self.index_path} 加载索引...")
            index = faiss.read_index(self.index_path)
            
            # 验证索引维度
            if index.d != self.model.config.hidden_size:
                raise Exception(f"索引维度不匹配: 期望 {self.model.config.hidden_size}，实际 {index.d}")
                
            # 验证索引大小
            if index.ntotal != len(self.qa_data):
                raise Exception(f"索引大小不匹配: 期望 {len(self.qa_data)}，实际 {index.ntotal}")
                
            print(f"成功加载索引，包含 {index.ntotal} 条向量")
            return index
        except Exception as e:
            print(f"加载索引失败: {str(e)}")
            print("将重新创建索引...")
            return self._create_index()
            
    def _create_index(self):
        """创建FAISS索引"""
        print("创建新的FAISS索引...")
        # 获取BERT模型输出维度
        dimension = self.model.config.hidden_size
        
        # 创建索引
        index = faiss.IndexFlatL2(dimension)
        
        # 添加问题向量到索引
        print(f"正在为 {len(self.qa_data)} 条问答对建立索引...")
        try:
            for i, qa in enumerate(self.qa_data):
                if i % 100 == 0:  # 每100条打印一次进度
                    print(f"处理进度: {i}/{len(self.qa_data)} ({i/len(self.qa_data)*100:.1f}%)")
                vector = self.encode_text(qa['question'])
                index.add(vector)
                
            print("索引创建完成")
            return index
        except Exception as e:
            print(f"创建索引失败: {str(e)}")
            raise
    
    def encode_text(self, text: str, use_cache: bool = True) -> np.ndarray:
        """将文本编码为向量，使用平均池化和注意力机制"""
        # 检查缓存
        if use_cache and text in self.vector_cache:
            return self.vector_cache[text]
            
        inputs = self.tokenizer(
            text,
            padding=True,
            truncation=True,
            max_length=128,
            return_tensors="pt"
        ).to(self.device)
        
        with torch.no_grad():
            outputs = self.model(**inputs)
            # 获取所有token的隐藏状态
            hidden_states = outputs.last_hidden_state
            
            # 计算注意力权重
            attention_weights = torch.nn.functional.softmax(
                torch.matmul(hidden_states, hidden_states.transpose(-1, -2)) 
                / np.sqrt(hidden_states.size(-1)), dim=-1)
            
            # 加权平均得到文本表示
            weighted_states = torch.matmul(attention_weights, hidden_states)
            embeddings = torch.mean(weighted_states, dim=1).cpu().numpy()
            
            # 归一化
            embeddings = embeddings / np.linalg.norm(embeddings, axis=1, keepdims=True)
            
        # 更新缓存
        if use_cache:
            # 如果缓存已满，删除最早的条目
            if len(self.vector_cache) >= self.cache_size_limit:
                oldest_key = next(iter(self.vector_cache))
                del self.vector_cache[oldest_key]
            self.vector_cache[text] = embeddings
            
        return embeddings
    
    def _warmup_model(self):
        """预热模型，确保第一次推理不会太慢"""
        try:
            dummy_text = "小麦种植"
            with torch.no_grad():
                inputs = self.tokenizer(
                    dummy_text,
                    padding=True,
                    truncation=True,
                    max_length=128,
                    return_tensors="pt"
                ).to(self.device)
                self.model(**inputs)
            print("模型预热完成")
        except Exception as e:
            print(f"模型预热失败: {str(e)}")
            
    def encode_batch(self, texts: List[str], use_cache: bool = True) -> np.ndarray:
        """批量编码文本"""
        # 收集未缓存的文本
        uncached_texts = []
        uncached_indices = []
        result_vectors = [None] * len(texts)
        
        # 检查缓存
        for i, text in enumerate(texts):
            if use_cache and text in self.vector_cache:
                result_vectors[i] = self.vector_cache[text]
            else:
                uncached_texts.append(text)
                uncached_indices.append(i)
                
        if uncached_texts:
            # 分批处理未缓存的文本
            all_embeddings = []
            for i in range(0, len(uncached_texts), self.batch_size):
                batch_texts = uncached_texts[i:i + self.batch_size]
                
                try:
                    # 批量编码
                    inputs = self.tokenizer(
                        batch_texts,
                        padding=True,
                        truncation=True,
                        max_length=128,
                        return_tensors="pt"
                    ).to(self.device)
                    
                    with torch.no_grad():
                        outputs = self.model(**inputs)
                        hidden_states = outputs.last_hidden_state
                        
                        # 计算注意力权重
                        attention_weights = torch.nn.functional.softmax(
                            torch.matmul(hidden_states, hidden_states.transpose(-1, -2)) 
                            / np.sqrt(hidden_states.size(-1)), dim=-1)
                        
                        # 加权平均得到文本表示
                        weighted_states = torch.matmul(attention_weights, hidden_states)
                        batch_embeddings = torch.mean(weighted_states, dim=1).cpu().numpy()
                        
                        # 归一化
                        batch_embeddings = batch_embeddings / np.linalg.norm(batch_embeddings, axis=1, keepdims=True)
                        all_embeddings.append(batch_embeddings)
                        
                except Exception as e:
                    print(f"批处理编码失败: {str(e)}")
                    continue
            
            if all_embeddings:
                embeddings = np.vstack(all_embeddings)
                
                # 更新缓存和结果
                for i, (idx, text) in enumerate(zip(uncached_indices, uncached_texts)):
                    if i < len(embeddings):
                        vector = embeddings[i:i+1]
                        if use_cache:
                            if len(self.vector_cache) >= self.cache_size_limit:
                                oldest_key = next(iter(self.vector_cache))
                                del self.vector_cache[oldest_key]
                            self.vector_cache[text] = vector
                        result_vectors[idx] = vector
                    
        # 合并所有向量
        valid_vectors = [v for v in result_vectors if v is not None]
        if not valid_vectors:
            raise Exception("没有成功编码的文本")
        return np.vstack(valid_vectors)
    
    def classify_question(self, question: str) -> str:
        """对问题进行分类"""
        # 使用语义相似度来判断问题类型
        try:
            # 获取问题向量
            question_vector = self.encode_text(question)
            
            # 计算与各类型的相似度
            type_scores = {}
            for q_type, indices in self.type2index.items():
                type_vectors = []
                for idx in indices[:10]:  # 每个类型取前10个样本
                    type_vectors.append(self.encode_text(self.qa_data[idx]['question']))
                if type_vectors:
                    type_vector = np.mean(np.vstack(type_vectors), axis=0)
                    similarity = np.dot(question_vector.flatten(), type_vector.flatten())
                    type_scores[q_type] = similarity
            
            # 返回最相似的类型
            if type_scores:
                best_type = max(type_scores.items(), key=lambda x: x[1])[0]
                return best_type
            
            return "其他"
            
        except Exception as e:
            print(f"问题分类失败: {str(e)}")
            return "其他"
    
    def retrieve_candidates(self, query: str, question_type: str = None, confidence: float = None, top_k: int = 10) -> List[dict]:
        """根据分类置信度动态检索候选答案"""
        try:
            # 处理增强问题 - 提取地块和传感器信息
            original_query = query
            enhanced_query = query
            field_info = None
            sensor_info = None
            data_trend = None
            
            # 提取地块信息
            field_info_match = re.search(r'\[地块信息:\s*(.*?)\]', query)
            if field_info_match:
                field_info = field_info_match.group(1)
                # 保留地块信息用于检索
                enhanced_query = query
            
            # 提取传感器信息
            sensor_info_match = re.search(r'\[传感器信息:\s*(.*?)\]', query)
            if sensor_info_match:
                sensor_info = sensor_info_match.group(1)
            
            # 提取数据趋势信息
            trend_info_match = re.search(r'\[数据趋势:\s*(.*?)\]', query)
            if trend_info_match:
                data_trend = trend_info_match.group(1)
            
            # 如果没有提供外部分类结果，则使用内部分类
            if question_type is None or confidence is None:
                # 使用增强查询进行分类，保留地块信息以提高准确性
                question_type, confidence = self.classify_question_with_confidence(enhanced_query)
            
            print(f"问题分类: {question_type}, 置信度: {confidence:.4f}")
            if field_info:
                print(f"地块信息: {field_info}")
            if sensor_info:
                print(f"传感器信息: {sensor_info}")
            if data_trend:
                print(f"数据趋势: {data_trend}")
            
            # 记录开始时间
            start_time = time.time()
            
            # 根据置信度和问题类型调整检索策略
            if confidence >= 0.8:
                # 高置信度：主分类检索更多结果
                candidates = self.retrieve(enhanced_query, question_type, top_k * 2)
                print(f"高置信度检索: 从 {question_type} 类中检索 {len(candidates)} 条结果")
            elif confidence >= 0.5:
                # 中等置信度：主分类 + 相关分类
                main_candidates = self.retrieve(enhanced_query, question_type, top_k)
                related_types = self._get_related_types(question_type)
                related_candidates = []
                
                # 从相关分类中获取更多结果
                for rel_type in related_types[:3]:
                    rel_results = self.retrieve(enhanced_query, rel_type, top_k // 2)
                    # 过滤掉相似度过低的结果
                    rel_results = [r for r in rel_results if r['similarity'] >= 0.5]
                    related_candidates.extend(rel_results)
                
                # 合并并按相似度排序
                candidates = main_candidates + related_candidates
                candidates.sort(key=lambda x: x['similarity'], reverse=True)
                print(f"中等置信度检索: 主分类 {len(main_candidates)} 条 + 相关分类 {len(related_candidates)} 条")
            else:
                # 低置信度：全局检索 + 相似度过滤
                all_candidates = []
                for q_type in self.type2index.keys():
                    type_results = self.retrieve(enhanced_query, q_type, top_k // 2)
                    # 只保留相似度较高的结果
                    type_results = [r for r in type_results if r['similarity'] >= 0.4]
                    all_candidates.extend(type_results)
                
                # 按相似度排序并去重
                seen_answers = set()
                unique_candidates = []
                for c in sorted(all_candidates, key=lambda x: x['similarity'], reverse=True):
                    answer_hash = hashlib.md5(c['answer'].encode()).hexdigest()
                    if answer_hash not in seen_answers:
                        seen_answers.add(answer_hash)
                        unique_candidates.append(c)
                
                candidates = unique_candidates
                print(f"低置信度检索: 从所有分类中检索 {len(candidates)} 条结果")
            
            # 最终结果处理
            # 1. 去除重复内容
            seen_answers = set()
            unique_candidates = []
            for c in candidates:
                answer_hash = hashlib.md5(c['answer'].encode()).hexdigest()
                if answer_hash not in seen_answers:
                    seen_answers.add(answer_hash)
                    unique_candidates.append(c)
            
            # 2. 按相似度排序并限制返回数量
            final_candidates = sorted(unique_candidates, key=lambda x: x['similarity'], reverse=True)[:top_k]
            
            # 3. 添加元信息
            for c in final_candidates:
                c['retrieval_score'] = c['similarity']
                c['question_type'] = c.get('type', question_type)
            
            return final_candidates
                
        except Exception as e:
            print(f"检索候选答案失败: {str(e)}")
            return []
            
    def classify_question_with_confidence(self, question: str) -> Tuple[str, float]:
        """对问题进行分类并返回置信度"""
        try:
            # 获取问题向量
            question_vector = self.encode_text(question)
            
            # 计算与各类型的相似度
            type_scores = {}
            for q_type, indices in self.type2index.items():
                type_vectors = []
                for idx in indices[:10]:  # 每个类型取前10个样本
                    type_vectors.append(self.encode_text(self.qa_data[idx]['question']))
                if type_vectors:
                    type_vector = np.mean(np.vstack(type_vectors), axis=0)
                    similarity = np.dot(question_vector.flatten(), type_vector.flatten())
                    type_scores[q_type] = similarity
            
            # 获取最相似的类型及其置信度
            if type_scores:
                best_type = max(type_scores.items(), key=lambda x: x[1])
                return best_type[0], float(best_type[1])
            
            return "其他", 0.0
            
        except Exception as e:
            print(f"问题分类失败: {str(e)}")
            return "其他", 0.0
            
    
    def retrieve(self, query: str, question_type: str, top_k: int = 10) -> List[dict]:
        """
        基于BERT的语义检索算法
        
        特点：
        1. 分层检索策略
        2. 动态相似度阈值
        3. 多样性采样
        4. 质量过滤
        """
        start_time = time.time()
        
        # 1. 编码查询文本
        query_vector = self.encode_text(query)
        encode_time = time.time() - start_time
        
        # 2. 分层检索
        candidates = []
        seen_answers = set()
        
        # 2.1 同类型检索
        type_indices = self.type2index.get(question_type, [])
        if type_indices:
            # 设置动态相似度阈值
            base_threshold = self.similarity_thresholds.get(question_type, 0.7)
            similarity_threshold = base_threshold * (1 - len(candidates)/top_k)
            
            # FAISS检索
            D, I = self.index.search(query_vector, min(top_k * 2, len(type_indices)))
            
            # 质量过滤
            for score, idx in zip(D[0], I[0]):
                if idx in type_indices:
                    similarity = 1 / (1 + score)
                    if similarity >= similarity_threshold:
                        qa_pair = self.qa_data[idx]
                        
                        # 答案质量检查
                        answer = qa_pair['answer'].strip()
                        if self._check_answer_quality(answer):
                            # 去重检查
                            answer_hash = hashlib.md5(answer.encode()).hexdigest()
                            if answer_hash not in seen_answers:
                                seen_answers.add(answer_hash)
                                candidates.append({
                                    **qa_pair,
                                    'similarity': float(similarity),
                                    'source': 'type_match'
                                })
        
        # 2.2 相关类型检索
        if len(candidates) < top_k:
            related_types = self._get_related_types(question_type)
            remaining_slots = top_k - len(candidates)
            
            for rel_type in related_types:
                if len(candidates) >= top_k:
                    break
                    
                rel_indices = self.type2index.get(rel_type, [])
                if rel_indices:
                    rel_threshold = self.similarity_thresholds.get(rel_type, 0.6)
                    D, I = self.index.search(query_vector, min(remaining_slots * 2, len(rel_indices)))
                    
                    for score, idx in zip(D[0], I[0]):
                        if idx in rel_indices:
                            similarity = 1 / (1 + score)
                            if similarity >= rel_threshold:
                                qa_pair = self.qa_data[idx]
                                answer = qa_pair['answer'].strip()
                                
                                if self._check_answer_quality(answer):
                                    answer_hash = hashlib.md5(answer.encode()).hexdigest()
                                    if answer_hash not in seen_answers:
                                        seen_answers.add(answer_hash)
                                        candidates.append({
                                            **qa_pair,
                                            'similarity': float(similarity),
                                            'source': 'related_type'
                                        })
        
        # 3. 多样性重排序
        final_candidates = self._diversity_rerank(candidates, query, top_k)
        
        # 4. 记录检索统计信息
        total_time = time.time() - start_time
        self._log_retrieval_stats(query, question_type, final_candidates, total_time)
        
        return final_candidates

    def _check_answer_quality(self, answer: str) -> bool:
        """检查答案质量"""
        if not answer or len(answer) < 20:  # 过滤太短的答案
            return False
        
        # 检查是否包含完整句子
        if '。' not in answer and '！' not in answer and '？' not in answer:
            return False
        
        # 检查是否包含数字信息
        has_numbers = any(c.isdigit() for c in answer)
        
        # 检查是否包含关键词标记
        has_keywords = any(kw in answer for kw in ['首先', '其次', '最后', '注意', '建议'])
        
        # 返回综合评估结果
        return has_numbers or has_keywords

    def _diversity_rerank(self, candidates: List[dict], query: str, top_k: int) -> List[dict]:
        """多样性重排序"""
        if not candidates:
            return []
        
        # 按相似度排序
        candidates.sort(key=lambda x: x['similarity'], reverse=True)
        
        # 初始化结果列表
        selected = [candidates[0]]  # 选择最相似的作为第一个
        candidates = candidates[1:]
        
        # 计算所有候选答案的向量表示
        candidate_vectors = []
        for candidate in candidates:
            vector = self.encode_text(candidate['answer'])
            candidate_vectors.append(vector)
        
        # 迭代选择剩余的候选
        while len(selected) < top_k and candidates:
            max_diversity = float('-inf')
            best_idx = -1
            
            # 计算每个候选与已选答案的多样性得分
            for i, candidate in enumerate(candidates):
                min_similarity = float('inf')
                
                # 计算与已选答案的最小相似度
                for selected_item in selected:
                    similarity = np.dot(
                        candidate_vectors[i].flatten(),
                        self.encode_text(selected_item['answer']).flatten()
                    )
                    min_similarity = min(min_similarity, similarity)
                
                # 多样性得分 = 原始相似度 * (1 + 多样性奖励)
                diversity_score = candidate['similarity'] * (1 + (1 - min_similarity))
                
                if diversity_score > max_diversity:
                    max_diversity = diversity_score
                    best_idx = i
            
            if best_idx != -1:
                selected.append(candidates.pop(best_idx))
                candidate_vectors.pop(best_idx)
            else:
                break
        
        return selected

    def _log_retrieval_stats(self, query: str, question_type: str, candidates: List[dict], total_time: float):
        """记录检索统计信息"""
        print(f"\n{'='*50}")
        print(f"检索统计信息:")
        print(f"问题: {query}")
        print(f"问题类型: {question_type}")
        print(f"\n召回结果数量: {len(candidates)}")
        
        if candidates:
            similarities = [c['similarity'] for c in candidates]
            print(f"相似度范围: {min(similarities):.4f} - {max(similarities):.4f}")
            print(f"平均相似度: {sum(similarities)/len(similarities):.4f}")
            
            sources = {}
            for c in candidates:
                source = c.get('source', 'unknown')
                sources[source] = sources.get(source, 0) + 1
            print("\n来源分布:")
            for source, count in sources.items():
                print(f"- {source}: {count}")
        
        print(f"\n总耗时: {total_time*1000:.2f}ms")
        print(f"{'='*50}\n")

    def rerank(self, query: str, candidates: List[dict]) -> Tuple[dict, float]:
        """基于BERT的多特征融合重排算法
        
        特征包括:
        1. BERT语义相似度
        2. 问题类型匹配度
        3. 关键词覆盖率
        4. 答案质量分数
        5. 长度相似度
        """
        start_time = time.time()
        
        if not candidates:
            return None, 0.0
            
        # 处理增强问题 - 提取实际查询内容和上下文信息
        cleaned_query = query
        
        # 从问题中移除地块信息标记
        field_info_match = re.search(r'\[地块信息:\s*(.*?)\]', query)
        if field_info_match:
            cleaned_query = re.sub(r'\s*\[地块信息:\s*.*?\]', '', cleaned_query)
            
        # 从问题中移除传感器信息标记
        sensor_info_match = re.search(r'\[传感器信息:\s*(.*?)\]', cleaned_query)
        if sensor_info_match:
            cleaned_query = re.sub(r'\s*\[传感器信息:\s*.*?\]', '', cleaned_query)
            
        # 从问题中移除数据趋势标记
        trend_info_match = re.search(r'\[数据趋势:\s*(.*?)\]', cleaned_query)
        if trend_info_match:
            cleaned_query = re.sub(r'\s*\[数据趋势:\s*.*?\]', '', cleaned_query)
        
        # 获取问题类型
        question_type = candidates[0].get('type', '')
        
        # 1. 计算BERT语义相似度
        encode_start = time.time()
        
        # 编码查询 - 使用清理后的查询以及地块信息
        query_vector = self.encode_text(query)  # 使用完整查询以包含地块信息
        
        # 批量编码候选答案
        candidate_texts = []
        for candidate in candidates:
            # 将问题和答案拼接以获取更好的语义表示
            text = f"{candidate['question']} {candidate['answer']}"
            candidate_texts.append(text)
            
        candidate_vectors = self.encode_batch(candidate_texts)
        
        # 计算余弦相似度
        semantic_scores = np.dot(candidate_vectors, query_vector.T).reshape(-1)
        semantic_scores = (semantic_scores + 1) / 2  # 归一化到[0,1]范围
        
        encode_time = time.time() - encode_start
        
        # 2. 计算问题类型匹配度
        type_scores = []
        # 使用增强的查询进行分类，以获得更准确的问题类型
        query_type = self.classify_question(query)  
        for candidate in candidates:
            if candidate.get('type') == query_type:
                type_scores.append(1.0)
            else:
                type_scores.append(0.3)  # 给予一个基础分数
                
        # 3. 计算关键词覆盖率
        keyword_scores = []
        # 从问题中提取关键词 - 使用清理后的查询
        query_keywords = set(self.tokenizer.tokenize(cleaned_query))
        query_keywords = {w for w in query_keywords if len(w) > 1}  # 过滤掉单字词
        
        for candidate in candidates:
            answer = candidate['answer']
            answer_keywords = set(self.tokenizer.tokenize(answer))
            answer_keywords = {w for w in answer_keywords if len(w) > 1}
            
            # 计算关键词覆盖率
            if query_keywords:
                coverage = len(query_keywords & answer_keywords) / len(query_keywords)
            else:
                coverage = 0.5  # 默认值
                
            keyword_scores.append(coverage)
            
        # 4. 计算答案质量分数
        quality_scores = []
        for candidate in candidates:
            answer = candidate['answer'].strip()
            
            # 基础分数
            score = 1.0
            
            # 根据答案长度调整分数
            if len(answer) < 20:
                score *= 0.5
            elif len(answer) > 500:
                score *= 0.8
                
            # 根据答案结构调整分数
            if '。' in answer:  # 包含完整句子
                score *= 1.2
            if any(kw in answer for kw in ['第一', '首先', '其次', '最后']):  # 包含结构化说明
                score *= 1.1
                
            # 根据是否包含数字调整分数
            if any(c.isdigit() for c in answer):
                score *= 1.1
                
            quality_scores.append(min(1.0, score))  # 确保分数不超过1
            
        # 5. 计算长度相似度
        length_scores = []
        query_len = len(query)
        for candidate in candidates:
            candidate_len = len(candidate['question'])
            # 使用高斯函数计算长度相似度
            length_diff = abs(query_len - candidate_len) / max(query_len, candidate_len)
            length_score = np.exp(-length_diff * 2)  # 差异越大,分数越低
            length_scores.append(length_score)
            
        # 特征融合
        feature_weights = {
            'semantic': 0.4,    # BERT语义相似度权重
            'type': 0.2,       # 问题类型匹配度权重
            'keyword': 0.2,    # 关键词覆盖率权重
            'quality': 0.1,    # 答案质量分数权重
            'length': 0.1      # 长度相似度权重
        }
        
        # 计算加权得分
        final_scores = []
        for i in range(len(candidates)):
            score = (
                feature_weights['semantic'] * semantic_scores[i] +
                feature_weights['type'] * type_scores[i] +
                feature_weights['keyword'] * keyword_scores[i] +
                feature_weights['quality'] * quality_scores[i] +
                feature_weights['length'] * length_scores[i]
            )
            final_scores.append(score)
            
        # 找出最佳匹配
        best_idx = np.argmax(final_scores)
        best_score = final_scores[best_idx]
        best_match = candidates[best_idx]
        
        # 记录重排序时间
        total_time = time.time() - start_time
        
        # 输出重排序详情
        print(f"\n{'='*50}")
        print("重排序详情:")
        print(f"问题: {query}")
        print(f"问题类型: {question_type}")
        print(f"\n最佳匹配 (得分: {best_score:.4f}):")
        print(f"问题: {best_match['question']}")
        print(f"答案: {best_match['answer']}")
        print(f"\n特征得分:")
        print(f"- BERT语义相似度: {semantic_scores[best_idx]:.4f}")
        print(f"- 问题类型匹配度: {type_scores[best_idx]:.4f}")
        print(f"- 关键词覆盖率: {keyword_scores[best_idx]:.4f}")
        print(f"- 答案质量分数: {quality_scores[best_idx]:.4f}")
        print(f"- 长度相似度: {length_scores[best_idx]:.4f}")
        print(f"\n处理时间:")
        print(f"- 编码时间: {encode_time*1000:.2f}ms")
        print(f"- 总时间: {total_time*1000:.2f}ms")
        print(f"{'='*50}\n")
        
        return best_match, float(best_score)

    def _get_related_types(self, question_type: str) -> List[str]:
        """
        获取与给定问题类型相关的其他类型
        
        Args:
            question_type: 问题类型
            
        Returns:
            相关问题类型列表
        """
        if not question_type or question_type not in self.type_relations:
            return list(self.type_relations.keys())
        
        return self.type_relations.get(question_type, [])