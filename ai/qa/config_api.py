"""
API 配置文件 — 替换原有的 ChatGLM，接入用户的 API
"""
import os
from openai import OpenAI

# ===== DeepSeek 客户端（农业知识问答主力）=====
deepseek_client = OpenAI(
    api_key="sk-5d6187ae0a2b4bb49aea59e8698b7cec",
    base_url="https://api.deepseek.com"
)
DEEPSEEK_MODEL = "DeepSeek-4.0pro"

# ===== 千问客户端（备选模型）=====
qwen_client = OpenAI(
    api_key="sk-46142fae8c184d08ac7064303a85cbeb",
    base_url="https://dashscope.aliyuncs.com/compatible-mode/v1"
)
QWEN_MODEL = "qwen3.7-plus-2026-05-26"

# ===== 默认使用 DeepSeek =====
default_client = deepseek_client
default_model = DEEPSEEK_MODEL
