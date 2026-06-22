import sys
import os
from pathlib import Path

# 将项目根目录添加到Python路径
project_root = Path(__file__).parent
sys.path.append(str(project_root))

# 启动FastAPI应用
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("src.test_app:app", host="127.0.0.1", port=8001, reload=True) 