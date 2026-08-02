// ============================================================
// 音频管理器 — 背景音乐 + 音效/语音
// ============================================================

type AudioCache = Record<string, HTMLAudioElement>;

export class AudioManager {
  private static instance: AudioManager;

  static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  private bgmCache: AudioCache = {};
  private effectCache: AudioCache = {};
  private currentBGM: HTMLAudioElement | null = null;
  private currentBGMName: string = '';
  private loaded: boolean = false;

  private readonly BGM_BASE = '/assets/musics/bgm/';
  private readonly SKILL_BASE = '/assets/musics/skills/';
  private readonly EFFECTS_BASE = '/assets/musics/effects/';

  private constructor() {}

  /** 预加载所有音频 */
  loadAll(): void {
    if (this.loaded) return;
    this.loaded = true;

    // 预加载 BGM
    const bgms = ['menu_BGM', 'choose_BGM', 'fight_BGM', 'fight_begin'];

    // 预加载全局音效（effects）
    const effectNames = ['damage'];
    for (const name of effectNames) {
      const audio = new Audio(`${this.EFFECTS_BASE}${name}.mp3`);
      audio.preload = 'auto';
      this.effectCache[name] = audio;
    }
    for (const name of bgms) {
      const audio = new Audio(`${this.BGM_BASE}${name}.mp3`);
      audio.preload = 'auto';
      this.bgmCache[name] = audio;
    }

    // 预加载技能/死亡语音
    const heroes = ['simayi', 'huanggai', 'guanyu', 'zhangfei', 'zhenji', 'xusheng', 'machao'];
    for (const hero of heroes) {
      const d = new Audio(`${this.SKILL_BASE}${hero}_dead.mp3`);
      d.preload = 'auto';
      this.effectCache[`${hero}_dead`] = d;

      const a1 = new Audio(`${this.SKILL_BASE}${hero}_1.mp3`);
      a1.preload = 'auto';
      this.effectCache[`${hero}_1`] = a1;

      const a2 = new Audio(`${this.SKILL_BASE}${hero}_2.mp3`);
      a2.preload = 'auto';
      this.effectCache[`${hero}_2`] = a2;
    }
  }

  /** 播放背景音乐（自动循环，自动停止当前 BGM） */
  playBGM(name: string, volume: number = 0.4): void {
    if (this.currentBGMName === name) return; // 已经在播放

    // 停止当前 BGM
    if (this.currentBGM) {
      this.currentBGM.pause();
      this.currentBGM.currentTime = 0;
    }

    const audio = this.bgmCache[name];
    if (!audio) {
      console.warn(`BGM ${name} 未预加载`);
      return;
    }

    audio.loop = true;
    if (name === 'fight_BGM') {
      volume = 0.1;
    }
    audio.volume = volume;
    audio.currentTime = 0;
    audio.play().catch(() => {});
    this.currentBGM = audio;
    this.currentBGMName = name;
  }

  /** 停止背景音乐 */
  stopBGM(): void {
    if (this.currentBGM) {
      this.currentBGM.pause();
      this.currentBGM.currentTime = 0;
      this.currentBGM = null;
      this.currentBGMName = '';
    }
  }

  /** 播放单次音效 */
  playEffect(name: string, volume: number = 0.5): void {
    const audio = this.effectCache[name];
    if (!audio) {
      // 尝试作为 BGM 音效播放（如 fight_begin）
      const bgmAudio = this.bgmCache[name];
      if (bgmAudio) {
        const clone = bgmAudio.cloneNode() as HTMLAudioElement;
        clone.volume = volume;
        clone.play().catch(() => {});
      }
      return;
    }
    // 克隆避免快速点击时重叠冲突
    const clone = audio.cloneNode() as HTMLAudioElement;
    clone.volume = volume;
    clone.play().catch(() => {});
  }

  /** 播放技能语音（从 _1 / _2 随机选一条） */
  playSkillVoice(hero: string): void {
    const idx = Math.random() < 0.5 ? 1 : 2;
    const key = `${hero}_${idx}`;
    this.playEffect(key, 0.6);
  }

  /** 播放死亡语音 */
  playDeadVoice(hero: string): void {
    this.playEffect(`${hero}_dead`, 1);
  }
}
