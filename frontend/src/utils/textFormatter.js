/**
 * 答案文本清洗和格式化工具
 */

/**
 * 清洗并格式化AI回答
 * @param {string} answer - 原始AI回答文本
 * @returns {string} - 清洗和格式化后的文本
 */
export const cleanAnswer = (answer) => {
  if (!answer) return '';
  
  // 步骤1：预处理 - 先处理加粗问题和清理多余空格
  let text = answer;
  
  // 首先确保句号后面有空格，这有助于后续分段
  text = text.replace(/([.。])\s*(?=[^.。\s])/g, '$1 ');
  
  // 去除行首行尾多余空格
  text = text.split('\n').map(line => line.trim()).join('\n');
  
  // 处理各种加粗格式，包括"**文字**"和"* * 文字 * *"格式
  text = text.replace(/\*\s*\*\s+([^*]+?)\s+\*\s*\*/g, '[$1]');
  text = text.replace(/\*\*([^*]+?)\*\*/g, '[$1]');
  
  // 步骤2：段落处理
  let lines = text.split('\n');
  let paragraphs = [];
  let currentParagraph = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // 跳过空行
    if (line === '') continue;
    
    // 确定当前行的类型
    const isListItem = /^\d+\./.test(line); // 数字列表项
    const isBulletItem = /^[•\-\*]/.test(line); // 符号列表项
    const isSubListItem = /^\s+[•\-\*]/.test(line); // 子列表项
    
    // 列表项处理 - 作为新段落
    if (isListItem || isBulletItem || isSubListItem) {
      // 如果当前有段落内容，先保存
      if (currentParagraph.trim()) {
        paragraphs.push(currentParagraph.trim());
        currentParagraph = '';
      }
      
      // 列表项内容增强
      let enhancedItem = line;
      
      // 数字列表项确保有空格和加粗序号
      if (isListItem) {
        enhancedItem = line.replace(/^(\d+)\./, '$1.');
      }
      
      // 统一符号列表项格式
      if (isBulletItem) {
        enhancedItem = line.replace(/^[•\-\*]\s*/, '• ');
      }
      
      paragraphs.push(enhancedItem);
      continue;
    }
    
    // 识别子项目内容（冒号后内容）
    const hasSubContent = /:(.+)$/.test(line);
    if (hasSubContent && !currentParagraph) {
      paragraphs.push(line);
      continue;
    }
    
    // 一般内容处理
    if (currentParagraph) {
      // 如果不以标点结尾且下一行不是列表项，则连接内容
      if (!/[.。!！?？]$/.test(currentParagraph) || 
          (i+1 < lines.length && !(/^\d+\./.test(lines[i+1]) || /^[•\-\*]/.test(lines[i+1])))) {
        currentParagraph += ' ' + line;
      } else {
        // 当前段落以标点结尾且换行，视为新段落
        paragraphs.push(currentParagraph.trim());
        currentParagraph = line;
      }
    } else {
      currentParagraph = line;
    }
  }
  
  // 添加最后一个段落
  if (currentParagraph.trim()) {
    paragraphs.push(currentParagraph.trim());
  }
  
  // 步骤3：整合及后处理
  let result = paragraphs.join('\n\n');
  
  // 清理括号格式，还原加粗效果
  result = result.replace(/\[([^\]]+)\]/g, '$1');
  
  // 确保列表项之间有适当的间隔
  result = result.replace(/(\d+\..*?)\n\n(\d+\.)/g, '$1\n$2');
  
  // 优化其他格式细节
  result = result
    // 调整标点符号周围的空格
    .replace(/([，。！？：；、])\s+/g, '$1 ')
    .replace(/\s+([，。！？：；、])/g, '$1')
    // 移除多余的空行
    .replace(/\n{3,}/g, '\n\n')
    // 确保段首没有空格
    .replace(/\n\s+/g, '\n');
  
  return result;
};

/**
 * 为Markdown文本添加样式
 * @param {string} text - Markdown格式的文本
 * @returns {string} - 简单处理后的文本，可用于显示
 */
export const formatMarkdown = (text) => {
  if (!text) return '';
  
  // 移除所有Markdown格式标记，保留纯文本内容
  let formatted = text
    // 去除所有加粗标记
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*\s*\*\s*([^*]+)\s*\*\s*\*/g, '$1')
    // 去除所有斜体标记
    .replace(/\*([^*]+)\*/g, '$1')
    // 去除所有代码块标记
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```/g, '').trim())
    .replace(/`([^`]+)`/g, '$1')
    // 去除所有链接标记，只保留链接文本
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
    // 去除图片标记
    .replace(/!\[([^\]]*)\]\([^\)]+\)/g, '[$1]')
    // 去除标题标记
    .replace(/^#+\s+(.*)$/gm, '$1')
    // 去除引用标记
    .replace(/^>\s+(.*)$/gm, '$1')
    // 清理列表标记但保留列表结构
    .replace(/^[-*+]\s+/gm, '• ')
    // 清理HTML标签
    .replace(/<[^>]*>/g, '');
  
  return formatted;
};

// 导出默认对象
export default {
  cleanAnswer,
  formatMarkdown
}; 