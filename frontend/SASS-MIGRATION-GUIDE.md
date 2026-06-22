# SASS 迁移指南：从 @import 到 @use/@forward

## 背景

Dart Sass 正在逐步废弃 `@import` 规则，将在 Dart Sass 3.0.0 版本中完全移除。本指南旨在帮助开发者将 SASS 代码从旧的 `@import` 语法迁移到新的 `@use` 和 `@forward` 语法。

## 为什么要迁移

- `@import` 规则将在 Dart Sass 3.0.0 中被移除
- 新的 `@use` 规则提供了更好的命名空间管理，避免样式冲突
- `@forward` 规则使模块组织更加清晰
- 新语法有助于提高代码可维护性

## 迁移步骤

### 1. 替换基本的 @import 语句

**旧语法:**
```scss
@import './variables.scss';
@import './mixins.scss';
```

**新语法:**
```scss
@use './variables.scss';
@use './mixins.scss';
```

### 2. 使用命名空间访问导入的成员

使用 `@use` 时，导入的样式会被放在以文件名命名的命名空间中。

**使用方式:**
```scss
@use './variables.scss';

.my-element {
  color: variables.$primary-color;
}
```

### 3. 自定义命名空间

可以为导入的模块指定一个更简短或更有意义的命名空间：

```scss
@use './variables.scss' as vars;
@use './mixins.scss' as mx;

.my-element {
  color: vars.$primary-color;
  @include mx.box-shadow();
}
```

### 4. 使用 `as *` 移除命名空间（慎用）

如果需要与旧的 `@import` 行为相似，可以使用 `as *` 语法：

```scss
@use './variables.scss' as *;

.my-element {
  // 直接使用变量，无需命名空间
  color: $primary-color;
}
```

**注意:** 这种方式可能导致命名冲突，应谨慎使用。

### 5. 使用 @forward 重新导出模块

如果需要创建一个聚合模块，可以使用 `@forward` 代替多个 `@import`：

**旧语法:**
```scss
// _index.scss
@import './variables';
@import './mixins';
@import './functions';
```

**新语法:**
```scss
// _index.scss
@forward './variables';
@forward './mixins';
@forward './functions';
```

然后在主文件中：

```scss
@use './styles/index' as styles;
```

## 常见问题

### Q: 我的项目中有很多 @import，如何批量迁移？
A: 建议分阶段迁移，先从基础样式和变量开始，然后逐步迁移其他文件。可以使用编辑器的搜索替换功能，但需要手动调整命名空间使用。

### Q: 迁移后样式不起作用了怎么办？
A: 检查是否正确使用了命名空间，例如 `variables.$color` 而不是直接使用 `$color`。

### Q: 有没有自动化工具可以帮助迁移？
A: Sass 官方提供了一个迁移工具：https://sass-lang.com/documentation/cli/migrator

## 更多资源

- [Sass 官方文档: @use](https://sass-lang.com/documentation/at-rules/use)
- [Sass 官方文档: @forward](https://sass-lang.com/documentation/at-rules/forward)
- [Sass 迁移指南](https://sass-lang.com/documentation/breaking-changes/import) 