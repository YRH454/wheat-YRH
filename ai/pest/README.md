# 数据集统计与划分工具

这个工具用于统计训练集中的类别数量，并将数据集划分为训练集和验证集。

## 功能特点

- 自动识别并统计训练集中的所有类别
- 支持多种文件名格式，包括"Aug_类别名_数字.jpg"和"cutworm0_0_数字.jpg"等
- 能够处理无法识别类别的图片，可选择归入"未分类"类别
- 计算每个类别的图片数量
- 支持多种图片格式（.jpg, .jpeg, .png, .bmp）
- 按照指定的比例（默认80%训练集、20%验证集）进行数据集的划分
- 保持每个类别的比例均衡分布
- 同时复制图像文件和对应的标签文件
- 自动生成适用于YOLOv8训练的YAML配置文件

## 使用方法

1. 确保你的训练数据位于 `data/datasets/images/train` 目录下，标签数据位于 `data/datasets/labels/train` 目录下
2. 运行脚本：

```bash
python src/dataset_split.py
```

3. 脚本会首先分析并显示数据集的类别统计信息
4. 如果检测到无法识别类别的图片，会询问是否将它们归入"未分类"类别
5. 询问是否生成YOLOv8配置文件
6. 然后询问是否继续将文件复制到训练集和验证集文件夹
7. 如果选择 `y`，脚本会创建以下目录并复制相应的文件：
   - `data/datasets/split/train` - 训练集图像
   - `data/datasets/split/val` - 验证集图像
   - `data/datasets/split/train_labels` - 训练集标签
   - `data/datasets/split/val_labels` - 验证集标签

## YOLOv8配置文件

如果选择生成YOLOv8配置文件，脚本会在 `data/datasets/dataset.yaml` 创建一个包含以下内容的YAML文件：

```yaml
path: /绝对路径/data/datasets/split
train: train
val: val
nc: 类别数量
names: [类别1, 类别2, ...]
```

这个配置文件可以直接用于YOLOv8的训练命令：

```bash
yolo train model=yolov8n.pt data=data/datasets/dataset.yaml epochs=100 imgsz=640
```

## 参数调整

如果需要调整验证集的比例或其他参数，可以直接修改 `src/dataset_split.py` 文件中的以下参数：

- `val_ratio`：验证集比例，默认为0.2（即20%）
- `seed`：随机种子，用于保证结果的可重现性，默认为42
- `yaml_file_path`：YOLOv8配置文件的保存路径，默认为"data/datasets/dataset.yaml"

## 自定义类别提取

如果你的数据集使用了不同的文件命名格式，你可以修改 `extract_class_name` 函数来适应你的需求。当前支持以下格式：

1. `Aug_类别名_数字.jpg`
2. `cutworm0_0_数字.jpg`（被归类为"cutworm"类别）
3. 其他通过下划线分隔的文件名（首部分被视为类别名）

## 输出示例

运行脚本后，你将看到类似下面的输出：

```
总共发现 2898 张图片文件
共找到 12 个类别:
  - 类别A: XX 张图片
  - 类别B: XX 张图片
  ...
  - cutworm: XX 张图片

划分结果:
  - 训练集: XXX 张图片
  - 验证集: XXX 张图片
  - 总计: XXXX 张图片

是否生成YOLOv8配置文件? (y/n): y

YOLOv8配置文件已保存到: data/datasets/dataset.yaml
类别总数: 12
类别列表: 类别1, 类别2, ...

是否将文件复制到训练集和验证集文件夹? (y/n): y

数据集划分完成!
  - 训练集图像保存在: data/datasets/split/train (XXX 张图片)
  - 验证集图像保存在: data/datasets/split/val (XXX 张图片)
  - 训练集标签保存在: data/datasets/split/train_labels (XXX 个标签文件)
  - 验证集标签保存在: data/datasets/split/val_labels (XXX 个标签文件)
  - 缺少标签文件: 训练集 X 个, 验证集 X 个
``` 