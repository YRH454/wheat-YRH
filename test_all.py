import requests, json, sys

print("=" * 60)
print("  Wheat Platform - End-to-End Test")
print("=" * 60)

# Test 1: AI Q&A with DeepSeek
print("\n[TEST 1] AI Q&A - DeepSeek")
try:
    r = requests.post('http://127.0.0.1:8000/api/qa',
        json={'question': '小麦叶子发黄怎么办', 'use_llm': True},
        timeout=90)
    d = r.json()
    if d.get('error'):
        print(f"  FAIL: {d['error']}")
    else:
        ans = d.get('answer', 'No answer')
        print(f"  OK - Answer ({len(ans)} chars):")
        print(f"  {ans[:250]}...")
except Exception as e:
    print(f"  FAIL: {e}")

# Test 2: Health check
print("\n[TEST 2] AI Service Health")
try:
    r = requests.get('http://127.0.0.1:8000/health', timeout=5)
    d = r.json()
    print(f"  Status: {d.get('status')}")
    print(f"  LLM API: {d.get('llm_api')}")
    print(f"  Soil Predictor: {d.get('soil_predictor')}")
    print(f"  Pest Detector: {d.get('pest_detector')}")
    print(f"  Database: {d.get('database')} ({d.get('data_count')} records)")
except Exception as e:
    print(f"  FAIL: {e}")

# Test 3: Backend API
print("\n[TEST 3] Backend API")
try:
    r = requests.get('http://127.0.0.1:5000/api/health', timeout=5)
    print(f"  OK - {r.json()}")
except Exception as e:
    print(f"  FAIL: {e}")

# Test 4: Frontend
print("\n[TEST 4] Frontend")
try:
    r = requests.get('http://127.0.0.1:3000', timeout=5)
    print(f"  OK - Status {r.status_code} ({len(r.text)} bytes)")
except Exception as e:
    print(f"  FAIL: {e}")

# Test 5: Soil prediction
print("\n[TEST 5] Soil Moisture Prediction")
try:
    sensor_data = [{
        '10cm湿度(kg/m2)': 25.5, '40cm湿度(kg/m2)': 28.3,
        '100cm湿度(kg/m2)': 30.1, '200cm湿度(kg/m2)': 32.0,
        '10cm温度(K)': 288, '40cm温度(K)': 287, '100cm温度(K)': 286, '200cm温度(K)': 285,
        '地表温度(K)': 290, '气温(℃)': 22, '降水量(mm/per3-hour)': 0, '风速(m/s)': 3.5
    }]
    r = requests.post('http://127.0.0.1:8000/api/soil/predict',
        json={'sensor_data': sensor_data}, timeout=30)
    d = r.json()
    if d.get('error'):
        print(f"  FAIL: {d['error']}")
    else:
        print(f"  OK - Prediction result: {json.dumps(d, ensure_ascii=False)[:200]}")
except Exception as e:
    print(f"  FAIL: {e}")

# Test 6: Pest detection health
print("\n[TEST 6] Pest Detection (health check)")
try:
    # Just check the health endpoint for pest detector
    r = requests.get('http://127.0.0.1:8000/health', timeout=5)
    d = r.json()
    print(f"  Pest Detector Available: {d.get('pest_detector')}")
except Exception as e:
    print(f"  FAIL: {e}")

# Test 7: HDFS data
print("\n[TEST 7] HDFS Data")
import subprocess
result = subprocess.run(
    'wsl -d Ubuntu -u root bash -c "export JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64; export HADOOP_HOME=/opt/hadoop; export PATH=/usr/bin:/bin:\$JAVA_HOME/bin:\$HADOOP_HOME/bin; hdfs dfs -ls -R /wheat/ 2>&1 | head -12"',
    shell=True, capture_output=True, text=True, timeout=30
)
if 'wheat' in result.stdout:
    print(f"  OK - HDFS data available")
    for line in result.stdout.strip().split('\n')[:8]:
        print(f"  {line}")
else:
    print(f"  FAIL or empty: {result.stdout[:200]}")

print("\n" + "=" * 60)
print("  Tests Complete")
print("=" * 60)
