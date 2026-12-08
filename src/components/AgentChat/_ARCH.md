# Agent 聊天界面

浮动聊天入口使用 Portal 挂载到 body，通过 VisualViewport 更新安全边距，避免页面变换/内容宽度影响固定定位。独立 /chat 的滚动锁在卸载时释放。

ChatLauncher.tsx 是首屏轻量入口，点击后 lazy 加载完整 AgentChat，initialOpen 控制首次打开。useFloatingLauncher 共享可视窗口定位，避免懒加载前后出现按钮位置差异。

useVoice.ts 管理麦克风权限、转写草稿与逐段朗读。voiceAudio.ts 将本机录音转为 16 kHz 单声道 WAV，经同源会话 API 转写。/chat 与聊天抽屉共享控件及 Voice.module.css，身份或会话切换时释放音频资源。

手机 HoldToTalk 使用指针捕获处理长按、松手和上滑取消。liveCaptions 通过 AudioWorklet 采集约 2.5 秒的 PCM 片段，串行提交预览转写。松手后以完整录音定稿，预览和最终转写分别限流。

输入区采用单行布局，附件集中在加号菜单。页面与抽屉按同一会话 ID 读取状态，前台恢复或重新联网后核对历史，不自动重发消息。

手机输入框轻点进入键盘，长按后显示转写预览，松手将定稿追加到原草稿。VoiceCall 与 callAudio 使用同一聊天身份、会话和 MiniMax 语音接口，按停顿分轮，朗读时关闭采集，用户可点按钮打断；挂断释放设备并核对会话历史。
