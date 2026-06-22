import os
import glob

def process_label_file(file_path):
    # 读取文件内容
    with open(file_path, 'r') as f:
        lines = f.readlines()
    
    # 检查是否需要修改
    modified = False
    new_lines = []
    for line in lines:
        parts = line.strip().split()
        if parts and parts[0] == '0':  # 如果第一个数字是0
            parts[0] = '11'  # 将0改为11
            new_line = ' '.join(parts) + '\n'
            modified = True
            new_lines.append(new_line)
        else:
            new_lines.append(line)
    
    # 如果有修改，写回文件
    if modified:
        with open(file_path, 'w') as f:
            f.writelines(new_lines)
        return True
    return False

def main():
    # 处理训练集标签
    label_dir = 'D:/python/mzb/wheat/datasets/labels/train'
    
    # 获取所有以cuteorm开头的txt文件
    pattern = os.path.join(label_dir, 'cutworm*.txt')
    label_files = glob.glob(pattern)
    
    # 统计信息
    total_files = len(label_files)
    modified_files = 0
    
    print(f'找到 {total_files} 个cuteorm开头的标签文件')
    
    # 处理每个文件
    for file_path in label_files:
        if process_label_file(file_path):
            modified_files += 1
            print(f'已修改文件: {os.path.basename(file_path)}')
    
    print(f'\n处理完成:')
    print(f'总文件数: {total_files}')
    print(f'修改文件数: {modified_files}')

if __name__ == '__main__':
    main() 