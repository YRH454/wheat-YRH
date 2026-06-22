#!/bin/bash
export JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64
export HADOOP_HOME=/opt/hadoop
export PATH=/usr/bin:/bin:$JAVA_HOME/bin:$HADOOP_HOME/bin

# Create directories
$HADOOP_HOME/bin/hdfs dfs -mkdir -p /wheat/data/soil /wheat/data/pest /wheat/data/qa /wheat/models

# Upload soil data
cp /mnt/d/比赛开发/deep-learning-of-wheat/ai/soil/data/processed/merged_soil_data.csv /tmp/
$HADOOP_HOME/bin/hdfs dfs -put -f /tmp/merged_soil_data.csv /wheat/data/soil/

# Upload raw soil data files
for f in /mnt/d/比赛开发/deep-learning-of-wheat/ai/soil/data/raw/*.csv; do
    cp "$f" /tmp/
    $HADOOP_HOME/bin/hdfs dfs -put -f "/tmp/$(basename "$f")" /wheat/data/soil/
done

# Upload QA data
cp /mnt/d/比赛开发/deep-learning-of-wheat/ai/qa/data/processed/all_qa.csv /tmp/
$HADOOP_HOME/bin/hdfs dfs -put -f /tmp/all_qa.csv /wheat/data/qa/

# Upload pest model
cp /mnt/d/比赛开发/deep-learning-of-wheat/ai/pest/model/best.pt /tmp/
$HADOOP_HOME/bin/hdfs dfs -put -f /tmp/best.pt /wheat/models/pest_yolov8.pt

echo "=== HDFS wheat data ==="
$HADOOP_HOME/bin/hdfs dfs -ls -R /wheat/
