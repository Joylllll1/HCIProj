# Bookmarks

帖子收藏，支持文件夹管理。

## MODIFIED Requirements

### Requirement: 收藏支持文件夹系统
收藏功能 SHALL 支持文件夹系统，用户可以创建文件夹并收藏到具体文件夹。

#### Scenario: 收藏到文件夹
- **WHEN** 用户收藏内容时选择文件夹
- **THEN** 内容被添加到所选文件夹

#### Scenario: 在文件夹间切换
- **WHEN** 用户在收藏页面切换文件夹
- **THEN** 显示当前文件夹中的收藏内容

### Requirement: 默认"全部"文件夹
系统 SHALL 提供"全部"默认文件夹，包含用户所有收藏的内容。

#### Scenario: 全部文件夹内容
- **WHEN** 用户查看"全部"文件夹
- **THEN** 显示用户收藏的所有帖子
