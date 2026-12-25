(function (global) {
  'use strict';

  const TOTAL_STAGES = 100;

  const WORLDS = [
    {
      id: 1,
      name: '황금 사막',
      enName: 'Diamond Land',
      emoji: '🏜️',
      subtitle: '탁 트인 황금 사막 아레나 · 사막 드래곤 보스!',
      bgGradient: ['#F2D892', '#E2BD6B'],
      groundColor: '#DEC17D',
      gridLineColor: 'rgba(150, 114, 46, 0.24)',
      wallTop: '#E86A28',
      wallSide: '#A43216',
      wallStripe: '#7A200E',
      borderColor: '#C97B2B',
      accentColor: '#F08C00',
      decorType: 'dune',
      bossName: 'GOLD REX',
      bossColors: ['#E89611', '#FFE066', '#FFF3B0'],
      bossPattern: 'scales',
      bgmNotes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99]
    },
    {
      id: 2,
      name: '초록 평원',
      enName: 'Green Land',
      emoji: '🌿',
      subtitle: '싱그러운 초원 아레나 · 본 드래곤 보스!',
      bgGradient: ['#9AE060', '#79C93E'],
      groundColor: '#86D24F',
      gridLineColor: 'rgba(64, 128, 30, 0.22)',
      wallTop: '#D67B28',
      wallSide: '#8C4514',
      wallStripe: '#5E2B0A',
      borderColor: '#58A328',
      accentColor: '#37B24D',
      decorType: 'grass',
      bossName: 'BONE TITAN',
      bossColors: ['#EFE8DF', '#C7B8A8', '#8D4949'],
      bossPattern: 'ribs',
      bgmNotes: [587.33, 739.99, 880.0, 739.99, 659.25, 783.99, 987.77, 880.0]
    },
    {
      id: 3,
      name: '에메랄드 바다',
      enName: 'Aqua Oasis',
      emoji: '🌊',
      subtitle: '청록빛 오아시스 · 아이스 리바이어던 보스!',
      bgGradient: ['#5CE0D6', '#38C4BC'],
      groundColor: '#43CCC4',
      gridLineColor: 'rgba(16, 112, 126, 0.22)',
      wallTop: '#EAF8FF',
      wallSide: '#2C8CE6',
      wallStripe: '#185BB0',
      borderColor: '#1E8FB0',
      accentColor: '#0CA678',
      decorType: 'ripple',
      water: true,
      bossName: 'FROST WYRM',
      bossColors: ['#228BE6', '#A5D8FF', '#FFFFFF'],
      bossPattern: 'crystal',
      bgmNotes: [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33]
    },
    {
      id: 4,
      name: '눈꽃 왕국',
      enName: 'Snow Land',
      emoji: '❄️',
      subtitle: '얼음 결정 설원 · 다크 팬텀 드래곤 보스!',
      bgGradient: ['#BCEAFF', '#98D9FA'],
      groundColor: '#A9DEF8',
      gridLineColor: 'rgba(72, 152, 200, 0.24)',
      wallTop: '#74D8FF',
      wallSide: '#2890CC',
      wallStripe: '#1A6294',
      borderColor: '#42A5D8',
      accentColor: '#228BE6',
      decorType: 'snow',
      bossName: 'SHADOW KING',
      bossColors: ['#23263A', '#FFD43B', '#4CC9F0'],
      bossPattern: 'armor',
      bgmNotes: [659.25, 783.99, 987.77, 783.99, 698.46, 880.0, 1046.5, 987.77]
    },
    {
      id: 5,
      name: '연꽃 호수',
      enName: 'Lotus Pond',
      emoji: '🪷',
      subtitle: '거대 연잎 호수 아레나 · 천사 황제 드래곤!',
      bgGradient: ['#68E3D0', '#44CEB8'],
      groundColor: '#50D6C2',
      gridLineColor: 'rgba(18, 132, 120, 0.20)',
      wallTop: '#FFD43B',
      wallSide: '#C98A1A',
      wallStripe: '#8E580A',
      borderColor: '#1AA690',
      accentColor: '#12B886',
      decorType: 'lily',
      water: true,
      bossName: 'SERAPH DRAGON',
      bossColors: ['#FFB82E', '#FFF6D6', '#74D4FF'],
      bossPattern: 'angel',
      bgmNotes: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99]
    },
    {
      id: 6,
      name: '용암 협곡',
      enName: 'Magma Canyon',
      emoji: '🌋',
      subtitle: '붉은 화산암 협곡 · 용암 화염 드래곤!',
      bgGradient: ['#F2A57E', '#DE7A54'],
      groundColor: '#DF8B68',
      gridLineColor: 'rgba(140, 48, 24, 0.24)',
      wallTop: '#FF7034',
      wallSide: '#781D14',
      wallStripe: '#4A0E0A',
      borderColor: '#C93818',
      accentColor: '#E8590C',
      decorType: 'lava',
      bossName: 'MAGMA DRAKE',
      bossColors: ['#E8381A', '#FFB82E', '#2A1818'],
      bossPattern: 'spiky',
      bgmNotes: [440.0, 523.25, 659.25, 587.33, 523.25, 659.25, 783.99, 659.25]
    },
    {
      id: 7,
      name: '벚꽃 정원',
      enName: 'Sakura Valley',
      emoji: '🌸',
      subtitle: '꽃잎 날리는 분홍 정원 · 벚꽃 황제 뱀!',
      bgGradient: ['#F8BBD0', '#E88EB2'],
      groundColor: '#EEA4C2',
      gridLineColor: 'rgba(168, 68, 114, 0.20)',
      wallTop: '#FFF0F6',
      wallSide: '#D64586',
      wallStripe: '#9E245C',
      borderColor: '#D64586',
      accentColor: '#E64980',
      decorType: 'sakura',
      bossName: 'SAKURA EMPEROR',
      bossColors: ['#E6397A', '#FFFFFF', '#FFD43B'],
      bossPattern: 'diamond',
      bgmNotes: [587.33, 659.25, 880.0, 987.77, 880.0, 659.25, 783.99, 659.25]
    },
    {
      id: 8,
      name: '수정 동굴',
      enName: 'Crystal Cavern',
      emoji: '🔮',
      subtitle: '보랏빛 보석 광산 · 아메시스트 로드!',
      bgGradient: ['#C9A9F8', '#A27AE8'],
      groundColor: '#B28EEB',
      gridLineColor: 'rgba(84, 46, 152, 0.22)',
      wallTop: '#E5DBFF',
      wallSide: '#6741D9',
      wallStripe: '#42209E',
      borderColor: '#7048E8',
      accentColor: '#7950F2',
      decorType: 'crystal',
      bossName: 'AMETHYST LORD',
      bossColors: ['#6C5CE7', '#E5DBFF', '#4DE2FF'],
      bossPattern: 'crystal',
      bgmNotes: [523.25, 622.25, 783.99, 932.33, 783.99, 622.25, 698.46, 783.99]
    },
    {
      id: 9,
      name: '사탕 왕국',
      enName: 'Candy Kingdom',
      emoji: '🍭',
      subtitle: '달콤한 민트 젤리 아레나 · 슈가 타이탄!',
      bgGradient: ['#9CF0C8', '#6CDCA8'],
      groundColor: '#7DE2B4',
      gridLineColor: 'rgba(26, 134, 92, 0.20)',
      wallTop: '#FF85B3',
      wallSide: '#E03E7E',
      wallStripe: '#FFFFFF',
      borderColor: '#F06595',
      accentColor: '#20C997',
      decorType: 'candy',
      bossName: 'SUGAR TITAN',
      bossColors: ['#FF4D79', '#FFE066', '#4DE2FF'],
      bossPattern: 'rainbow',
      bgmNotes: [659.25, 783.99, 880.0, 1046.5, 987.77, 880.0, 783.99, 659.25]
    },
    {
      id: 10,
      name: '황금 천공성',
      enName: 'Sky Sanctuary',
      emoji: '👑',
      subtitle: '구름 위의 성 · 전설의 오메가 드래곤!',
      bgGradient: ['#9CD8FF', '#64B8FA'],
      groundColor: '#7AC4F5',
      gridLineColor: 'rgba(32, 108, 176, 0.22)',
      wallTop: '#FFE066',
      wallSide: '#E09814',
      wallStripe: '#A86200',
      borderColor: '#FAB005',
      accentColor: '#F59F00',
      decorType: 'clouds',
      bossName: 'OMEGA DRAGON',
      bossColors: ['#FFB703', '#FFFFFF', '#33B5FF'],
      bossPattern: 'angel',
      bgmNotes: [523.25, 659.25, 783.99, 1046.5, 1174.66, 1046.5, 987.77, 1046.5]
    },
    {
      id: 11,
      name: '해바라기 들판',
      enName: 'Sunflower Field',
      emoji: '🌻',
      subtitle: '해님이 웃는 꽃밭 · 해바라기 거인!',
      bgGradient: ['#E2EC7C', '#C3D64A'],
      groundColor: '#CFDF5E',
      gridLineColor: 'rgba(112, 128, 24, 0.22)',
      borderColor: '#F2B705',
      accentColor: '#E8A200',
      decorType: 'sunflower',
      bossName: 'SUNNY GIANT',
      bossColors: ['#FFC107', '#6B3F14', '#FFF3B0'],
      bossPattern: 'spotted',
      bgmNotes: [587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 659.25]
    },
    {
      id: 12,
      name: '깊은 바닷속',
      enName: 'Deep Ocean',
      emoji: '🐠',
      subtitle: '보글보글 푸른 바다 · 바다의 왕 크라켄!',
      bgGradient: ['#5FA8F2', '#3A83DC'],
      groundColor: '#4A94E8',
      gridLineColor: 'rgba(14, 60, 134, 0.22)',
      borderColor: '#1C5FB8',
      accentColor: '#1C7ED6',
      decorType: 'bubble',
      water: true,
      bossName: 'KRAKEN KING',
      bossColors: ['#7A2BD9', '#5CE0FF', '#FF8A65'],
      bossPattern: 'spotted',
      bgmNotes: [440.0, 554.37, 659.25, 880.0, 739.99, 659.25, 554.37, 493.88]
    },
    {
      id: 13,
      name: '버섯 숲',
      enName: 'Mushroom Forest',
      emoji: '🍄',
      subtitle: '알록달록 버섯 마을 · 버섯 대왕!',
      bgGradient: ['#B9D59A', '#93B874'],
      groundColor: '#A4C685',
      gridLineColor: 'rgba(66, 96, 40, 0.22)',
      borderColor: '#7A5C3A',
      accentColor: '#C92A2A',
      decorType: 'mushroom',
      bossName: 'MUSHROOM KING',
      bossColors: ['#E03131', '#FFFFFF', '#FFE8CC'],
      bossPattern: 'dots',
      bgmNotes: [523.25, 622.25, 783.99, 622.25, 698.46, 830.61, 1046.5, 783.99]
    },
    {
      id: 14,
      name: '단풍 계곡',
      enName: 'Maple Valley',
      emoji: '🍁',
      subtitle: '울긋불긋 가을 산책길 · 단풍 드래곤!',
      bgGradient: ['#F6C37C', '#E59A4C'],
      groundColor: '#EDB064',
      gridLineColor: 'rgba(140, 70, 16, 0.22)',
      borderColor: '#B8541A',
      accentColor: '#D9480F',
      decorType: 'maple',
      bossName: 'MAPLE DRAGON',
      bossColors: ['#D9480F', '#FFD43B', '#862E00'],
      bossPattern: 'tiger',
      bgmNotes: [493.88, 587.33, 739.99, 659.25, 587.33, 739.99, 880.0, 739.99]
    },
    {
      id: 15,
      name: '별빛 밤하늘',
      enName: 'Starry Night',
      emoji: '🌌',
      subtitle: '반짝반짝 별이 쏟아지는 밤 · 은하 뱀!',
      bgGradient: ['#5566B4', '#36458C'],
      groundColor: '#44549E',
      gridLineColor: 'rgba(180, 200, 255, 0.18)',
      borderColor: '#8C9BE8',
      accentColor: '#5C7CFA',
      decorType: 'star',
      dark: true,
      bossName: 'GALAXY SERPENT',
      bossColors: ['#C93FD6', '#FFE066', '#8CE8FF'],
      bossPattern: 'star',
      bgmNotes: [659.25, 830.61, 987.77, 1244.51, 987.77, 830.61, 739.99, 830.61]
    },
    {
      id: 16,
      name: '장난감 나라',
      enName: 'Toy Town',
      emoji: '🧸',
      subtitle: '크레파스로 그린 놀이방 · 장난감 로봇왕!',
      bgGradient: ['#FFE3C8', '#F7C79C'],
      groundColor: '#FBD6B2',
      gridLineColor: 'rgba(176, 104, 48, 0.2)',
      borderColor: '#FF8787',
      accentColor: '#FF6B6B',
      decorType: 'doodle',
      bossName: 'ROBO REX',
      bossColors: ['#339AF0', '#FFD43B', '#FA5252'],
      bossPattern: 'armor',
      bgmNotes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 783.99]
    },
    {
      id: 17,
      name: '공룡 정글',
      enName: 'Dino Jungle',
      emoji: '🦕',
      subtitle: '쿵쿵 발자국을 따라가요 · 티라노 대왕!',
      bgGradient: ['#7CCB72', '#4FA24C'],
      groundColor: '#62B65C',
      gridLineColor: 'rgba(20, 78, 28, 0.24)',
      borderColor: '#2F7A34',
      accentColor: '#2F9E44',
      decorType: 'footprint',
      bossName: 'T-REX KING',
      bossColors: ['#8A5A2B', '#FFE066', '#4A2C10'],
      bossPattern: 'tiger',
      bgmNotes: [392.0, 466.16, 587.33, 523.25, 466.16, 587.33, 698.46, 587.33]
    },
    {
      id: 18,
      name: '레몬 해변',
      enName: 'Lemon Beach',
      emoji: '🍋',
      subtitle: '새콤달콤 노란 바닷가 · 레몬 상어!',
      bgGradient: ['#FFF3A0', '#F7DC5C'],
      groundColor: '#FBE77C',
      gridLineColor: 'rgba(168, 132, 10, 0.2)',
      borderColor: '#40C057',
      accentColor: '#F08C00',
      decorType: 'lemon',
      bossName: 'LEMON SHARK',
      bossColors: ['#1098AD', '#FFFFFF', '#FFE066'],
      bossPattern: 'ribs',
      bgmNotes: [587.33, 698.46, 880.0, 1046.5, 880.0, 932.33, 783.99, 698.46]
    },
    {
      id: 19,
      name: '네온 도시',
      enName: 'Neon City',
      emoji: '🤖',
      subtitle: '번쩍번쩍 미래 도시 · 네온 사이보그!',
      bgGradient: ['#4C5A78', '#2F3A54'],
      groundColor: '#3C4865',
      gridLineColor: 'rgba(76, 224, 255, 0.2)',
      borderColor: '#22D3EE',
      accentColor: '#0C8599',
      decorType: 'neon',
      dark: true,
      bossName: 'NEON CYBORG',
      bossColors: ['#12B5CB', '#F72585', '#1B1F3B'],
      bossPattern: 'armor',
      bgmNotes: [440.0, 523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 523.25]
    },
    {
      id: 20,
      name: '우주 대왕국',
      enName: 'Cosmic Kingdom',
      emoji: '🚀',
      subtitle: '별나라 마지막 결전장 · 우주 대황제!',
      bgGradient: ['#A35BD6', '#7436AE'],
      groundColor: '#8A48C4',
      gridLineColor: 'rgba(255, 214, 255, 0.18)',
      borderColor: '#FFD43B',
      accentColor: '#9C36B5',
      decorType: 'planet',
      dark: true,
      bossName: 'COSMIC EMPEROR',
      bossColors: ['#FFD43B', '#FFFFFF', '#FF6BD6'],
      bossPattern: 'angel',
      bgmNotes: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1174.66, 1046.5, 1318.51]
    }
  ];

  const SKINS = [
    {
      id: 'crimson',
      name: '레드 드래곤',
      emoji: '🐉',
      unlockStage: 0,
      pattern: 'spiky',
      colors: ['#E82348', '#FF6B8A', '#FFB3C6'],
      spikeColor: '#FF85A1',
      hornColor: '#FFD43B',
      splatterColor: '#FF2E55'
    },
    {
      id: 'rainbow',
      name: '무지개 드래곤',
      emoji: '🌈',
      unlockStage: 0,
      rainbow: true,
      pattern: 'rainbow',
      colors: ['#FF4D79', '#FFA94D', '#FFE066', '#51CF66', '#339AF0', '#9775FA'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFD43B',
      splatterColor: '#FF6B9D'
    },
    {
      id: 'pinklace',
      name: '핑크 다이아',
      emoji: '🌸',
      unlockStage: 2,
      pattern: 'diamond',
      colors: ['#E6397A', '#FFFFFF', '#FF9EC4'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFE066',
      splatterColor: '#FF4791'
    },
    {
      id: 'cobalt',
      name: '블루 스파이크',
      emoji: '💙',
      unlockStage: 6,
      pattern: 'spotted',
      colors: ['#1C5DF2', '#64D2FF', '#122E8C'],
      spikeColor: '#FFB3C6',
      hornColor: '#FFD43B',
      splatterColor: '#2979FF'
    },
    {
      id: 'crystal',
      name: '실버 크리스탈',
      emoji: '❄️',
      unlockStage: 11,
      pattern: 'crystal',
      colors: ['#E8F1F8', '#B6D0E8', '#FFFFFF'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFD43B',
      splatterColor: '#74C0FC'
    },
    {
      id: 'amethyst',
      name: '퍼플 오로라',
      emoji: '🔮',
      unlockStage: 16,
      pattern: 'crystal',
      colors: ['#6C5CE7', '#A29BFE', '#DFE6E9'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFE066',
      splatterColor: '#7950F2'
    },
    {
      id: 'shadow',
      name: '블랙 골드',
      emoji: '⚡',
      unlockStage: 22,
      pattern: 'armor',
      colors: ['#232634', '#FFD43B', '#3E435A'],
      spikeColor: '#FFD43B',
      hornColor: '#FFD43B',
      splatterColor: '#343A40'
    },
    {
      id: 'magma',
      name: '용암 화염룡',
      emoji: '🔥',
      unlockStage: 28,
      pattern: 'spiky',
      colors: ['#E8381A', '#FFB82E', '#FFF3B0'],
      spikeColor: '#FFE066',
      hornColor: '#FF7034',
      splatterColor: '#FF592B'
    },
    {
      id: 'seraph',
      name: '황금 천사룡',
      emoji: '👑',
      unlockStage: 35,
      pattern: 'angel',
      colors: ['#FFB703', '#FFF3B0', '#74C0FC'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFD43B',
      splatterColor: '#FFD43B'
    },
    {
      id: 'omega',
      name: '오메가 신룡',
      emoji: '✨',
      unlockStage: 42,
      pattern: 'angel',
      colors: ['#33B5FF', '#FFFFFF', '#FFE066'],
      spikeColor: '#FFE066',
      hornColor: '#FFFFFF',
      splatterColor: '#33B5FF'
    },
    {
      id: 'tiger',
      name: '호랑이 뱀',
      emoji: '🐯',
      unlockStage: 50,
      pattern: 'tiger',
      colors: ['#FF922B', '#2B1B12', '#FFF3E0'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFD43B',
      splatterColor: '#FF922B'
    },
    {
      id: 'watermelon',
      name: '수박 뱀',
      emoji: '🍉',
      unlockStage: 55,
      pattern: 'watermelon',
      colors: ['#2FB344', '#0F5B25', '#FF4D67'],
      spikeColor: '#FF4D67',
      hornColor: '#FFE066',
      splatterColor: '#FF4D67'
    },
    {
      id: 'heart',
      name: '하트 뱀',
      emoji: '💖',
      unlockStage: 60,
      pattern: 'heart',
      colors: ['#FF5FA2', '#FFFFFF', '#FFD6E8'],
      spikeColor: '#FFFFFF',
      hornColor: '#FFE066',
      splatterColor: '#FF5FA2'
    },
    {
      id: 'bee',
      name: '꿀벌 뱀',
      emoji: '🐝',
      unlockStage: 65,
      pattern: 'armor',
      colors: ['#FFC400', '#2A1E10', '#FFF3B0'],
      spikeColor: '#FFFFFF',
      hornColor: '#2A1E10',
      splatterColor: '#FFC400'
    },
    {
      id: 'starry',
      name: '별밤 뱀',
      emoji: '🌟',
      unlockStage: 70,
      pattern: 'star',
      colors: ['#3B3FB6', '#FFE066', '#8CE8FF'],
      spikeColor: '#FFE066',
      hornColor: '#FFE066',
      splatterColor: '#5C5FE8'
    },
    {
      id: 'robot',
      name: '로봇 뱀',
      emoji: '🤖',
      unlockStage: 75,
      pattern: 'crystal',
      colors: ['#A8B4C4', '#4DE2FF', '#5C6B7F'],
      spikeColor: '#4DE2FF',
      hornColor: '#FF6B6B',
      splatterColor: '#4DE2FF'
    },
    {
      id: 'dino',
      name: '공룡 뱀',
      emoji: '🦖',
      unlockStage: 80,
      pattern: 'spiky',
      colors: ['#4CB944', '#C8F169', '#1F6B2B'],
      spikeColor: '#FFB347',
      hornColor: '#FFF3B0',
      splatterColor: '#7CDB4A'
    },
    {
      id: 'ghost',
      name: '꼬마 유령 뱀',
      emoji: '👻',
      unlockStage: 85,
      pattern: 'dots',
      colors: ['#F4F1FF', '#B9A6FF', '#FFFFFF'],
      spikeColor: '#B9A6FF',
      hornColor: '#FFD43B',
      splatterColor: '#D0C2FF'
    },
    {
      id: 'neon',
      name: '네온 뱀',
      emoji: '💚',
      unlockStage: 92,
      pattern: 'tiger',
      colors: ['#16E08A', '#0B2447', '#F72585'],
      spikeColor: '#F72585',
      hornColor: '#4DE2FF',
      splatterColor: '#16E08A'
    },
    {
      id: 'cosmic',
      name: '우주 대황제',
      emoji: '🪐',
      unlockStage: 100,
      pattern: 'star',
      colors: ['#8A2BE2', '#FFD43B', '#FF6BD6'],
      spikeColor: '#FFD43B',
      hornColor: '#FFFFFF',
      splatterColor: '#C04DFF'
    }
  ];

  const HATS = [
    { id: 'crown', name: '황금 왕관', emoji: '👑', unlockStars: 0 },
    { id: 'horns', name: '드래곤 뿔', emoji: '😈', unlockStars: 0 },
    { id: 'wings', name: '천사 날개', emoji: '🪽', unlockStars: 12 },
    { id: 'halo', name: '별빛 고리', emoji: '🌟', unlockStars: 30 },
    { id: 'royal', name: '황제 대왕관', emoji: '💎', unlockStars: 60 }
  ];

  const UPGRADES = {
    startLevel: { id: 'startLevel', name: '시작 레벨', badge: 'Lv+', emoji: '💪', baseCost: 100, stepCost: 130, maxLv: 50 },
    speed:      { id: 'speed',      name: '스피드',   badge: 'SPD', emoji: '⚡', baseCost: 100, stepCost: 130, maxLv: 25 },
    magnet:     { id: 'magnet',     name: '먹이 흡입', badge: 'MAG', emoji: '🧲', baseCost: 100, stepCost: 130, maxLv: 25 }
  };

  function createRng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const WORLD_SHORT_LABELS = [
    '사막', '초원', '바다', '눈꽃', '연꽃',
    '용암', '벚꽃', '수정', '사탕', '천공',
    '꽃밭', '심해', '버섯', '단풍', '별밤',
    '장난감', '공룡', '레몬', '네온', '우주'
  ];

  const BOSS_LEVEL_CURVE = [
    180, 320, 520, 740, 980,
    1250, 1650, 2150, 2700, 3300,
    4000, 4800, 5600, 6500, 7500,
    8600, 9800, 11000, 12300, 13600,
    14200, 14800, 15400, 16000, 17000,
    18500, 20000, 21800, 23600, 25500,
    27600, 29800, 32200, 34800, 37500,
    40500, 43800, 47200, 51000, 55000,
    59500, 64000, 69000, 74500, 80000,
    84000, 88000, 92000, 96000, 100000
  ];
  for (let k = 1; k <= 50; k++) BOSS_LEVEL_CURVE.push(Math.round((100000 * 10 ** (k / 50)) / 5000) * 5000);

  const RAW_STAGES = [];
  for (let i = 0; i < TOTAL_STAGES; i++) {
    const id = i + 1;
    const worldId = Math.floor(i / 5) + 1;
    const subIdx = (i % 5) + 1;
    const label = WORLD_SHORT_LABELS[worldId - 1];
    const title = id === TOTAL_STAGES
      ? '최종 우주 결전!'
      : (id === 50 ? '오메가 결전!' : subIdx === 5 ? `${label} 보스 결전` : `${label} 아레나 ${subIdx}`);

    const t = Math.min(1, i / 49);
    const more = Math.max(0, (i - 49) / 50);
    const bossLevel = BOSS_LEVEL_CURVE[i];
    const startLv = Math.max(15, Math.round(bossLevel * (0.095 + t * 0.045)));
    const radius = Math.round((272 + t * 152 + more * 76) * 3);
    const huntSeconds = Math.round(65 + t * 35);
    const coinReward = Math.round(220 + i * 95 + (subIdx === 5 ? 180 : 0));
    const baseSpeed = Number((11.4 + t * 2.2).toFixed(2));
    const rivalCount = Math.round(40 + t * 24 + more * 8);

    RAW_STAGES.push({
      id,
      worldId,
      title,
      radius,
      huntSeconds,
      startLv,
      bossLevel,
      coinReward,
      baseSpeed,
      rivalCount
    });
  }

  const ZONE_TYPES = {
    feast: { label: '사탕밭', icon: '🍬', color: '#FF6BB5', radius: 30 },
    swarm: { label: '아기뱀 떼', icon: '🐣', color: '#FFD43B', radius: 24 },
    nest:  { label: '왕뱀 둥지', icon: '💀', color: '#FF4757', radius: 28 }
  };

  function ensureStageLayout(stage) {
    if (stage.zones) return stage;
    const rng = createRng(stage.id * 173 + 29);
    const R = stage.radius;
    const zones = [];
    const addZone = (type, x, z) => zones.push({ id: zones.length, type, x, z, r: ZONE_TYPES[type].radius });

    const a0 = rng() * Math.PI * 2;
    addZone('feast', Math.cos(a0) * 88, Math.sin(a0) * 88);
    addZone('swarm', Math.cos(a0 + 2.5) * 104, Math.sin(a0 + 2.5) * 104);

    const wanted = Math.round((R * R) / (128 * 128) * 0.8);
    for (let tries = 0; zones.length < wanted && tries < wanted * 14; tries++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * (R - 60);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (d < 118 || zones.some((o) => Math.hypot(o.x - x, o.z - z) < 116)) continue;
      const roll = rng();
      addZone(roll < 0.42 ? 'feast' : (roll < 0.72 ? 'swarm' : 'nest'), x, z);
    }

    const boostPads = [];
    const linked = new Set();
    for (const zn of zones) {
      const near = zones
        .filter((o) => o !== zn)
        .map((o) => ({ o, d: Math.hypot(o.x - zn.x, o.z - zn.z) }))
        .sort((p, q) => p.d - q.d)[0];
      if (!near || near.d > 230) continue;
      const key = [zn.id, near.o.id].sort((p, q) => p - q).join('-');
      if (linked.has(key)) continue;
      linked.add(key);
      const ang = Math.atan2(near.o.z - zn.z, near.o.x - zn.x);
      const bend = (rng() - 0.5) * 26;
      const from = zn.r + 8;
      const to = near.d - near.o.r - 8;
      for (let d = from; d <= to; d += 17) {
        const side = Math.sin(((d - from) / Math.max(1, to - from)) * Math.PI) * bend;
        boostPads.push({
          x: zn.x + Math.cos(ang) * d - Math.sin(ang) * side,
          z: zn.z + Math.sin(ang) * d + Math.cos(ang) * side,
          angle: ang
        });
      }
    }
    for (let d = 16; d < 56; d += 15) boostPads.push({ x: Math.cos(a0) * d, z: Math.sin(a0) * d, angle: a0 });

    stage.zones = zones;
    stage.boostPads = boostPads;
    return stage;
  }

  const STAGES = RAW_STAGES.map((raw) => ({ ...raw, world: WORLDS.find((w) => w.id === raw.worldId) }));

  function validateAllStages() {
    const errors = [];
    if (WORLDS.length * 5 !== TOTAL_STAGES || BOSS_LEVEL_CURVE.length !== TOTAL_STAGES) errors.push('월드나 보스 레벨 수가 스테이지 수와 맞지 않음');
    for (let i = 1; i < TOTAL_STAGES; i++) if (BOSS_LEVEL_CURVE[i] <= BOSS_LEVEL_CURVE[i - 1]) errors.push(`Stage ${i + 1}: 보스 레벨이 오르지 않음`);
    if (STAGES.length !== TOTAL_STAGES) errors.push(`Expected ${TOTAL_STAGES} stages, got ${STAGES.length}`);
    for (const s of STAGES) {
      ensureStageLayout(s);
      if (s.radius < 816) errors.push(`Stage ${s.id}: radius ${s.radius} < 816`);
      if (s.bossLevel <= s.startLv) errors.push(`Stage ${s.id}: bossLevel <= startLv`);
      if (s.zones.length < 20) errors.push(`Stage ${s.id}: only ${s.zones.length} zones`);
      for (const z of s.zones) {
        if (Math.hypot(z.x, z.z) + z.r > s.radius) errors.push(`Stage ${s.id}: zone ${z.id} outside arena`);
      }
      for (const bp of s.boostPads) {
        if (Math.hypot(bp.x, bp.z) > s.radius - 4) errors.push(`Stage ${s.id}: boost pad outside arena`);
      }
    }
    return errors;
  }

  const exported = {
    TOTAL_STAGES,
    WORLDS,
    SKINS,
    HATS,
    UPGRADES,
    STAGES,
    ZONE_TYPES,
    ensureStageLayout,
    validateAllStages
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    global.WormGame = global.WormGame || {};
    Object.assign(global.WormGame, exported);
  }
})(typeof window !== 'undefined' ? window : globalThis);
