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
      groundColor: '#FFD68C',
      floor: 'diamond',
      floorInk: '#C97A10',
      wallTop: '#E86A28',
      wallSide: '#A43216',
      wallStripe: '#7A200E',
      borderColor: '#C97B2B',
      accentColor: '#F08C00',
      decorType: 'dune',
      bossName: 'GOLD REX',
      bossColors: ['#A87414', '#E6BC42', '#FFF0B4'],
      bossPattern: 'boss'
    },
    {
      id: 2,
      name: '초록 평원',
      enName: 'Green Land',
      emoji: '🌿',
      subtitle: '싱그러운 초원 아레나 · 본 드래곤 보스!',
      bgGradient: ['#9AE060', '#79C93E'],
      groundColor: '#A2DB78',
      floor: 'marks',
      floorInk: '#2E8A2E',
      wallTop: '#D67B28',
      wallSide: '#8C4514',
      wallStripe: '#5E2B0A',
      borderColor: '#58A328',
      accentColor: '#37B24D',
      decorType: 'grass',
      bossName: 'BONE TITAN',
      bossColors: ['#EFE8DF', '#C7B8A8', '#8D4949'],
      bossPattern: 'ribs'
    },
    {
      id: 3,
      name: '에메랄드 바다',
      enName: 'Aqua Oasis',
      emoji: '🌊',
      subtitle: '청록빛 오아시스 · 아이스 리바이어던 보스!',
      bgGradient: ['#5CE0D6', '#38C4BC'],
      groundColor: '#35BFC4',
      floor: 'waves',
      floorInk: '#0A5A78',
      wallTop: '#EAF8FF',
      wallSide: '#2C8CE6',
      wallStripe: '#185BB0',
      borderColor: '#1E8FB0',
      accentColor: '#0CA678',
      decorType: 'ripple',
      water: true,
      bossName: 'FROST WYRM',
      bossColors: ['#228BE6', '#A5D8FF', '#FFFFFF'],
      bossPattern: 'crystal'
    },
    {
      id: 4,
      name: '눈꽃 왕국',
      enName: 'Snow Land',
      emoji: '❄️',
      subtitle: '얼음 결정 설원 · 다크 팬텀 드래곤 보스!',
      bgGradient: ['#BCEAFF', '#98D9FA'],
      groundColor: '#C9ECFA',
      floor: 'dots',
      floorInk: '#3A78C8',
      wallTop: '#74D8FF',
      wallSide: '#2890CC',
      wallStripe: '#1A6294',
      borderColor: '#42A5D8',
      accentColor: '#228BE6',
      decorType: 'snow',
      bossName: 'SHADOW KING',
      bossColors: ['#23263A', '#FFD43B', '#4CC9F0'],
      bossPattern: 'armor'
    },
    {
      id: 5,
      name: '연꽃 호수',
      enName: 'Lotus Pond',
      emoji: '🪷',
      subtitle: '거대 연잎 호수 아레나 · 천사 황제 드래곤!',
      bgGradient: ['#68E3D0', '#44CEB8'],
      groundColor: '#7FDCC6',
      floor: 'waves',
      floorInk: '#0A7A6A',
      wallTop: '#FFD43B',
      wallSide: '#C98A1A',
      wallStripe: '#8E580A',
      borderColor: '#1AA690',
      accentColor: '#12B886',
      decorType: 'lily',
      water: true,
      bossName: 'SERAPH DRAGON',
      bossColors: ['#FFB82E', '#FFF6D6', '#74D4FF'],
      bossPattern: 'angel'
    },
    {
      id: 6,
      name: '용암 협곡',
      enName: 'Magma Canyon',
      emoji: '🌋',
      subtitle: '붉은 화산암 협곡 · 용암 화염 드래곤!',
      bgGradient: ['#F2A57E', '#DE7A54'],
      groundColor: '#F3A17C',
      floor: 'diamond',
      floorInk: '#8A2A10',
      wallTop: '#FF7034',
      wallSide: '#781D14',
      wallStripe: '#4A0E0A',
      borderColor: '#C93818',
      accentColor: '#E8590C',
      decorType: 'lava',
      bossName: 'MAGMA DRAKE',
      bossColors: ['#E8381A', '#FFB82E', '#2A1818'],
      bossPattern: 'spiky'
    },
    {
      id: 7,
      name: '벚꽃 정원',
      enName: 'Sakura Valley',
      emoji: '🌸',
      subtitle: '꽃잎 날리는 분홍 정원 · 벚꽃 황제 뱀!',
      bgGradient: ['#F8BBD0', '#E88EB2'],
      groundColor: '#FFC0D8',
      floor: 'dots',
      floorInk: '#C83A78',
      wallTop: '#FFF0F6',
      wallSide: '#D64586',
      wallStripe: '#9E245C',
      borderColor: '#D64586',
      accentColor: '#E64980',
      decorType: 'sakura',
      bossName: 'SAKURA EMPEROR',
      bossColors: ['#E6397A', '#FFFFFF', '#FFD43B'],
      bossPattern: 'diamond'
    },
    {
      id: 8,
      name: '수정 동굴',
      enName: 'Crystal Cavern',
      emoji: '🔮',
      subtitle: '보랏빛 보석 광산 · 아메시스트 로드!',
      bgGradient: ['#C9A9F8', '#A27AE8'],
      groundColor: '#C7AAF5',
      floor: 'diamond',
      floorInk: '#5A2AB0',
      wallTop: '#E5DBFF',
      wallSide: '#6741D9',
      wallStripe: '#42209E',
      borderColor: '#7048E8',
      accentColor: '#7950F2',
      decorType: 'crystal',
      bossName: 'AMETHYST LORD',
      bossColors: ['#6C5CE7', '#E5DBFF', '#4DE2FF'],
      bossPattern: 'crystal'
    },
    {
      id: 9,
      name: '사탕 왕국',
      enName: 'Candy Kingdom',
      emoji: '🍭',
      subtitle: '달콤한 민트 젤리 아레나 · 슈가 타이탄!',
      bgGradient: ['#9CF0C8', '#6CDCA8'],
      groundColor: '#A5EFCB',
      floor: 'check',
      floorInk: '#1A9A70',
      wallTop: '#FF85B3',
      wallSide: '#E03E7E',
      wallStripe: '#FFFFFF',
      borderColor: '#F06595',
      accentColor: '#20C997',
      decorType: 'candy',
      bossName: 'SUGAR TITAN',
      bossColors: ['#FF4D79', '#FFE066', '#4DE2FF'],
      bossPattern: 'rainbow'
    },
    {
      id: 10,
      name: '황금 천공성',
      enName: 'Sky Sanctuary',
      emoji: '👑',
      subtitle: '구름 위의 성 · 전설의 오메가 드래곤!',
      bgGradient: ['#9CD8FF', '#64B8FA'],
      groundColor: '#A9DBFA',
      floor: 'dots',
      floorInk: '#2A6AC0',
      wallTop: '#FFE066',
      wallSide: '#E09814',
      wallStripe: '#A86200',
      borderColor: '#FAB005',
      accentColor: '#F59F00',
      decorType: 'clouds',
      bossName: 'OMEGA DRAGON',
      bossColors: ['#FFB703', '#FFFFFF', '#33B5FF'],
      bossPattern: 'angel'
    },
    {
      id: 11,
      name: '해바라기 들판',
      enName: 'Sunflower Field',
      emoji: '🌻',
      subtitle: '해님이 웃는 꽃밭 · 해바라기 거인!',
      bgGradient: ['#E2EC7C', '#C3D64A'],
      groundColor: '#E2EC84',
      floor: 'marks',
      floorInk: '#7A8A10',
      ball: 'orange',
      borderColor: '#F2B705',
      accentColor: '#E8A200',
      decorType: 'sunflower',
      bossName: 'SUNNY GIANT',
      bossColors: ['#FFC107', '#6B3F14', '#FFF3B0'],
      bossPattern: 'spotted'
    },
    {
      id: 12,
      name: '깊은 바닷속',
      enName: 'Deep Ocean',
      emoji: '🐠',
      subtitle: '보글보글 푸른 바다 · 바다의 왕 크라켄!',
      bgGradient: ['#5FA8F2', '#3A83DC'],
      groundColor: '#5DA5F0',
      floor: 'waves',
      floorInk: '#103A8A',
      borderColor: '#1C5FB8',
      accentColor: '#1C7ED6',
      decorType: 'bubble',
      water: true,
      bossName: 'KRAKEN KING',
      bossColors: ['#7A2BD9', '#5CE0FF', '#FF8A65'],
      bossPattern: 'spotted'
    },
    {
      id: 13,
      name: '버섯 숲',
      enName: 'Mushroom Forest',
      emoji: '🍄',
      subtitle: '알록달록 버섯 마을 · 버섯 대왕!',
      bgGradient: ['#B9D59A', '#93B874'],
      groundColor: '#B9D794',
      floor: 'marks',
      floorInk: '#3A6A20',
      borderColor: '#7A5C3A',
      accentColor: '#C92A2A',
      decorType: 'mushroom',
      bossName: 'MUSHROOM KING',
      bossColors: ['#E03131', '#FFFFFF', '#FFE8CC'],
      bossPattern: 'dots'
    },
    {
      id: 14,
      name: '단풍 계곡',
      enName: 'Maple Valley',
      emoji: '🍁',
      subtitle: '울긋불긋 가을 산책길 · 단풍 드래곤!',
      bgGradient: ['#F6C37C', '#E59A4C'],
      groundColor: '#FBC782',
      floor: 'diamond',
      floorInk: '#B05010',
      borderColor: '#B8541A',
      accentColor: '#D9480F',
      decorType: 'maple',
      bossName: 'MAPLE DRAGON',
      bossColors: ['#D9480F', '#FFD43B', '#862E00'],
      bossPattern: 'tiger'
    },
    {
      id: 15,
      name: '별빛 밤하늘',
      enName: 'Starry Night',
      emoji: '🌌',
      subtitle: '반짝반짝 별이 쏟아지는 밤 · 은하 뱀!',
      bgGradient: ['#5566B4', '#36458C'],
      groundColor: '#4A5BA8',
      floor: 'dots',
      floorInk: '#101A50',
      borderColor: '#8C9BE8',
      accentColor: '#5C7CFA',
      decorType: 'star',
      dark: true,
      bossName: 'GALAXY SERPENT',
      bossColors: ['#C93FD6', '#FFE066', '#8CE8FF'],
      bossPattern: 'star'
    },
    {
      id: 16,
      name: '장난감 나라',
      enName: 'Toy Town',
      emoji: '🧸',
      subtitle: '크레파스로 그린 놀이방 · 장난감 로봇왕!',
      bgGradient: ['#FFE3C8', '#F7C79C'],
      groundColor: '#FFDFC0',
      floor: 'check',
      floorInk: '#C86A30',
      borderColor: '#FF8787',
      accentColor: '#FF6B6B',
      decorType: 'doodle',
      bossName: 'ROBO REX',
      bossColors: ['#339AF0', '#FFD43B', '#FA5252'],
      bossPattern: 'armor'
    },
    {
      id: 17,
      name: '공룡 정글',
      enName: 'Dino Jungle',
      emoji: '🦕',
      subtitle: '쿵쿵 발자국을 따라가요 · 티라노 대왕!',
      bgGradient: ['#7CCB72', '#4FA24C'],
      groundColor: '#7ECB74',
      floor: 'marks',
      floorInk: '#1A6A2A',
      borderColor: '#2F7A34',
      accentColor: '#2F9E44',
      decorType: 'footprint',
      bossName: 'T-REX KING',
      bossColors: ['#8A5A2B', '#FFE066', '#4A2C10'],
      bossPattern: 'tiger'
    },
    {
      id: 18,
      name: '레몬 해변',
      enName: 'Lemon Beach',
      emoji: '🍋',
      subtitle: '새콤달콤 노란 바닷가 · 레몬 상어!',
      bgGradient: ['#FFF3A0', '#F7DC5C'],
      groundColor: '#FFEE92',
      floor: 'diamond',
      floorInk: '#C89A10',
      borderColor: '#40C057',
      accentColor: '#F08C00',
      decorType: 'lemon',
      bossName: 'LEMON SHARK',
      bossColors: ['#1098AD', '#FFFFFF', '#FFE066'],
      bossPattern: 'ribs'
    },
    {
      id: 19,
      name: '네온 도시',
      enName: 'Neon City',
      emoji: '🤖',
      subtitle: '번쩍번쩍 미래 도시 · 네온 사이보그!',
      bgGradient: ['#4C5A78', '#2F3A54'],
      groundColor: '#3F4C6B',
      floor: 'check',
      floorInk: '#0A1020',
      borderColor: '#22D3EE',
      accentColor: '#0C8599',
      decorType: 'neon',
      dark: true,
      bossName: 'NEON CYBORG',
      bossColors: ['#12B5CB', '#F72585', '#1B1F3B'],
      bossPattern: 'armor'
    },
    {
      id: 20,
      name: '우주 대왕국',
      enName: 'Cosmic Kingdom',
      emoji: '🚀',
      subtitle: '별나라 마지막 결전장 · 우주 대황제!',
      bgGradient: ['#A35BD6', '#7436AE'],
      groundColor: '#8F4FCB',
      floor: 'dots',
      floorInk: '#3A0A70',
      borderColor: '#FFD43B',
      accentColor: '#9C36B5',
      decorType: 'planet',
      dark: true,
      bossName: 'COSMIC EMPEROR',
      bossColors: ['#FFD43B', '#FFFFFF', '#FF6BD6'],
      bossPattern: 'angel'
    }
  ];

  const SKIN_TIERS = [
    { id: 'all',    label: '전체' },
    { id: 'animal', label: '🐾 동물·캐릭터' },
    { id: 'common', label: 'COMMON' },
    { id: 'rare',   label: 'RARE' },
    { id: 'epic',   label: 'EPIC' },
    { id: 'legend', label: 'LEGEND' },
    { id: 'vip',    label: 'VIP' }
  ];

  const SKINS = [
    {
      id: 'capybara', name: '카피바라', tier: 'epic', animal: true, headType: 'capybara', emoji: '🍊',
      unlockStage: 0, price: 0, pattern: 'capybara',
      colors: ['#A66E3E', '#7A4C24', '#C9935B'], spikeColor: '#FF8A14', hornColor: '#FF8A14', splatterColor: '#FF9828'
    },
    {
      id: 'pinkpig', name: '분홍 돼지', tier: 'vip', animal: true, headType: 'pig', emoji: '🐷',
      unlockStage: 0, price: 0, pattern: 'pinkpig',
      colors: ['#FFA4C0', '#FF789E', '#FFD4E2'], spikeColor: '#FF789E', hornColor: '#FF789E', splatterColor: '#FF72A4'
    },
    {
      id: 'cow', name: '얼룩 돼지', tier: 'rare', animal: true, headType: 'pig', emoji: '🐽',
      unlockStage: 0, price: 0, pattern: 'cow',
      colors: ['#FAF3EC', '#4A342B', '#FFE0D2'], spikeColor: '#FF85A8', hornColor: '#FFE0D2', splatterColor: '#FFFFFF'
    },
    {
      id: 'shiba', name: '시바견', tier: 'rare', animal: true, headType: 'dog', emoji: '🐕',
      unlockStage: 0, price: 0, pattern: 'shiba',
      colors: ['#E69A3C', '#C4721C', '#FFF6E6'], spikeColor: '#FFF6E6', hornColor: '#E69A3C', splatterColor: '#FFB038'
    },
    {
      id: 'duck', name: '아기 오리', tier: 'common', animal: true, headType: 'duck', emoji: '🐥',
      unlockStage: 1, price: 200, pattern: 'duck',
      colors: ['#FFE034', '#F0B810', '#FFF6A8'], spikeColor: '#FF8A14', hornColor: '#FFE034', splatterColor: '#FFE230'
    },
    {
      id: 'frog', name: '청개구리', tier: 'common', animal: true, headType: 'frog', emoji: '🐸',
      unlockStage: 3, price: 200, pattern: 'frog',
      colors: ['#32C82C', '#1D941C', '#D2F894'], spikeColor: '#88F468', hornColor: '#32C82C', splatterColor: '#40E84B'
    },
    {
      id: 'husky', name: '블루 허스키', tier: 'epic', animal: true, headType: 'dog', emoji: '🐺',
      unlockStage: 3, price: 250, pattern: 'husky',
      colors: ['#3B7CFF', '#1E4ECC', '#FFFFFF'], spikeColor: '#9CD8FF', hornColor: '#3B7CFF', splatterColor: '#3890FF'
    },
    {
      id: 'cheesecat', name: '치즈 고양이', tier: 'rare', animal: true, headType: 'cat', emoji: '🐱',
      unlockStage: 5, price: 300, pattern: 'cheesecat',
      colors: ['#FFA43B', '#D46814', '#FFF0D8'], spikeColor: '#FF94B4', hornColor: '#FFA43B', splatterColor: '#FFA038'
    },
    {
      id: 'bananacat', name: '바나나 고양이', tier: 'legend', animal: true, headType: 'bananacat', emoji: '🍌',
      unlockStage: 7, price: 500, pattern: 'bananacat',
      colors: ['#FFE028', '#F2C010', '#FFFFFF'], spikeColor: '#FFE028', hornColor: '#FFE028', splatterColor: '#FFE830'
    },
    {
      id: 'shark', name: '백상아리 상어', tier: 'legend', animal: true, headType: 'shark', emoji: '🦈',
      unlockStage: 9, price: 600, pattern: 'shark',
      colors: ['#4C86BA', '#26527C', '#F4F8FC'], spikeColor: '#76B0DE', hornColor: '#3B74A8', splatterColor: '#48A8F8'
    },
    {
      id: 'panda', name: '자이언트 판다', tier: 'epic', animal: true, headType: 'panda', emoji: '🐼',
      unlockStage: 11, price: 700, pattern: 'panda',
      colors: ['#F8FAFC', '#1A1822', '#E2E8F0'], spikeColor: '#1A1822', hornColor: '#1A1822', splatterColor: '#FFFFFF'
    },
    {
      id: 'franky', name: '프랑키 좀비', tier: 'epic', animal: true, headType: 'franky', emoji: '🧟',
      unlockStage: 15, price: 800, pattern: 'franky',
      colors: ['#7CE824', '#FF54C0', '#2F7A14'], spikeColor: '#FF6BD6', hornColor: '#FFE054', splatterColor: '#66E818'
    },

    {
      id: 'crimson', name: '레드 드래곤', tier: 'common', emoji: '🐉',
      unlockStage: 0, price: 0, pattern: 'spiky',
      colors: ['#E8192C', '#B40C20', '#FF54A8'], spikeColor: '#FFBAD4', hornColor: '#FFD43B', splatterColor: '#FF2E55'
    },
    {
      id: 'cobalt', name: '블루 바이퍼', tier: 'common', emoji: '💙',
      unlockStage: 0, price: 0, pattern: 'spotted',
      colors: ['#1C5DF2', '#64D2FF', '#122E8C'], spikeColor: '#B8ECFF', hornColor: '#FFD43B', splatterColor: '#2979FF'
    },
    {
      id: 'emerald', name: '그린 바이퍼', tier: 'common', emoji: '💚',
      unlockStage: 0, price: 0, pattern: 'spotted',
      colors: ['#2EC424', '#B6F248', '#146E18'], spikeColor: '#D4FF8A', hornColor: '#FFF3B0', splatterColor: '#36D830'
    },
    {
      id: 'crystal', name: '실버 화이트', tier: 'common', emoji: '❄️',
      unlockStage: 0, price: 0, pattern: 'crystal',
      colors: ['#EDF3FA', '#C0D0E2', '#FFFFFF'], spikeColor: '#FFFFFF', hornColor: '#FFD43B', splatterColor: '#FFFFFF'
    },
    {
      id: 'amber', name: '골든 바이퍼', tier: 'common', emoji: '💛',
      unlockStage: 2, price: 300, pattern: 'spiky',
      colors: ['#F5B400', '#C47600', '#FFF2A8'], spikeColor: '#FFF3A8', hornColor: '#FFE066', splatterColor: '#FFD000'
    },
    {
      id: 'hotpink', name: '핫핑크 바이퍼', tier: 'common', emoji: '🩷',
      unlockStage: 4, price: 350, pattern: 'spiky',
      colors: ['#FF3E9D', '#C2146E', '#FFB3DB'], spikeColor: '#FFD1EB', hornColor: '#FFE066', splatterColor: '#FF48A8'
    },
    {
      id: 'obsidian', name: '블랙 바이퍼', tier: 'common', emoji: '🖤',
      unlockStage: 6, price: 400, pattern: 'spiky',
      colors: ['#222430', '#101218', '#545B78'], spikeColor: '#A8B5CC', hornColor: '#FFD43B', splatterColor: '#485068'
    },
    {
      id: 'cyanviper', name: '아이스 아쿠아', tier: 'common', emoji: '🧊',
      unlockStage: 8, price: 450, pattern: 'spotted',
      colors: ['#12C6E8', '#9BF4FF', '#0C6B94'], spikeColor: '#D6FBFF', hornColor: '#FFFFFF', splatterColor: '#00C8F8'
    },

    {
      id: 'diamondback', name: '레드 다이아몬드백', tier: 'rare', emoji: '🐍',
      unlockStage: 0, price: 0, pattern: 'diamondback',
      colors: ['#E21B2D', '#18141C', '#FF8A9A'], spikeColor: '#FFB3C2', hornColor: '#FFD43B', splatterColor: '#FF3A6A'
    },
    {
      id: 'whitepython', name: '화이트 파이톤', tier: 'rare', emoji: '🤍',
      unlockStage: 10, price: 600, pattern: 'diamondback',
      colors: ['#F4F6FA', '#22242C', '#D8DCE6'], spikeColor: '#FFFFFF', hornColor: '#FFFFFF', splatterColor: '#FFFFFF'
    },
    {
      id: 'yellowpython', name: '골드 비단뱀', tier: 'rare', emoji: '👑',
      unlockStage: 12, price: 650, pattern: 'python',
      colors: ['#DEC824', '#28240C', '#F8F098'], spikeColor: '#FFF4A0', hornColor: '#FFE066', splatterColor: '#FFE800'
    },
    {
      id: 'pinklace', name: '핑크 다이아', tier: 'rare', emoji: '🌸',
      unlockStage: 14, price: 700, pattern: 'diamond',
      colors: ['#E6397A', '#FFFFFF', '#FF9EC4'], spikeColor: '#FFFFFF', hornColor: '#FFE066', splatterColor: '#FF4791'
    },
    {
      id: 'candycane', name: '사탕 지팡이', tier: 'rare', emoji: '🍬',
      unlockStage: 16, price: 750, pattern: 'cane',
      colors: ['#FFFFFF', '#E8203A', '#FFE4E8'], spikeColor: '#FF5470', hornColor: '#FFFFFF', splatterColor: '#FF4070'
    },
    {
      id: 'donut', name: '도넛 스프링클', tier: 'rare', emoji: '🍩',
      unlockStage: 18, price: 800, pattern: 'sprinkle',
      colors: ['#FF92CC', '#F6C28B', '#FFFFFF'], spikeColor: '#FFE066', hornColor: '#FFFFFF', splatterColor: '#FF66C4'
    },
    {
      id: 'watermelon', name: '수박 뱀', tier: 'rare', emoji: '🍉',
      unlockStage: 22, price: 900, pattern: 'watermelon',
      colors: ['#2FB344', '#0F5B25', '#FF4D67'], spikeColor: '#FF4D67', hornColor: '#FFE066', splatterColor: '#FF4D67'
    },

    {
      id: 'rainbow', name: '무지개 드래곤', tier: 'epic', emoji: '🌈',
      unlockStage: 0, price: 0, rainbow: true, pattern: 'rainbow',
      colors: ['#FF4D79', '#FFA94D', '#FFE066', '#51CF66', '#339AF0', '#9775FA'], spikeColor: '#FFFFFF', hornColor: '#FFD43B', splatterColor: '#FF6B9D'
    },
    {
      id: 'shadow', name: '아누비스 아머', tier: 'epic', emoji: '⚡',
      unlockStage: 25, price: 1200, pattern: 'armor',
      colors: ['#1E202C', '#FFD028', '#3A4CE0'], spikeColor: '#FFD43B', hornColor: '#FFD43B', splatterColor: '#FFD000'
    },
    {
      id: 'jade', name: '제이드 크리스탈', tier: 'epic', emoji: '💎',
      unlockStage: 28, price: 1350, pattern: 'jade',
      colors: ['#42E0C8', '#143266', '#B2FFF4'], spikeColor: '#9CFFF2', hornColor: '#B2FFF4', splatterColor: '#28E8D0'
    },
    {
      id: 'sunset', name: '선셋 플레임', tier: 'epic', emoji: '🌅',
      unlockStage: 32, price: 1500, pattern: 'sunset',
      colors: ['#F02678', '#FF9F28', '#6B28D9'], spikeColor: '#FFBC42', hornColor: '#FFE066', splatterColor: '#FF428E'
    },
    {
      id: 'amethyst', name: '퍼플 크리스탈', tier: 'epic', emoji: '🔮',
      unlockStage: 36, price: 1650, pattern: 'crystal',
      colors: ['#7848F2', '#B69EFF', '#2C1468'], spikeColor: '#FFFFFF', hornColor: '#FFE066', splatterColor: '#8A3FFC'
    },
    {
      id: 'beach', name: '비치 스트라이프', tier: 'epic', emoji: '🏖️',
      unlockStage: 44, price: 1950, pattern: 'beach',
      colors: ['#FF5A7A', '#FFFFFF', '#3FA9FF', '#FFFFFF', '#FFD43B', '#FFFFFF', '#58C94A', '#FFFFFF'], spikeColor: '#FFFFFF', hornColor: '#FFE066', splatterColor: '#FF48A0'
    },
    {
      id: 'tiger', name: '호랑이 뱀', tier: 'epic', emoji: '🐯',
      unlockStage: 50, price: 2200, pattern: 'tiger',
      colors: ['#FF922B', '#2B1B12', '#FFF3E0'], spikeColor: '#FFFFFF', hornColor: '#FFD43B', splatterColor: '#FF922B'
    },

    {
      id: 'aztec', name: '황금 아즈텍', tier: 'legend', emoji: '🗿',
      unlockStage: 54, price: 2600, pattern: 'aztec',
      colors: ['#F5AE18', '#22E6FF', '#1CA64C'], spikeColor: '#7CEEFF', hornColor: '#FFD43B', splatterColor: '#FFD000'
    },
    {
      id: 'magma', name: '인페르노 화염룡', tier: 'legend', emoji: '🔥',
      unlockStage: 58, price: 2900, pattern: 'inferno',
      colors: ['#FF2A14', '#FFD028', '#FF7B14'], spikeColor: '#FFE04A', hornColor: '#FF7034', splatterColor: '#FF681E'
    },
    {
      id: 'galaxy', name: '갤럭시 플라즈마', tier: 'legend', emoji: '🌌',
      unlockStage: 62, price: 3200, pattern: 'galaxy',
      colors: ['#224CFF', '#FF2ED6', '#FFD43B'], spikeColor: '#7CE4FF', hornColor: '#FFE066', splatterColor: '#9838FF'
    },
    {
      id: 'dino', name: '에메랄드 정글룡', tier: 'legend', emoji: '🦖',
      unlockStage: 66, price: 3500, pattern: 'spotted',
      colors: ['#189E28', '#82F238', '#0A4414'], spikeColor: '#98FF7C', hornColor: '#FFF3B0', splatterColor: '#2EE038'
    },
    {
      id: 'imperial', name: '황실 홍룡', tier: 'legend', emoji: '🏮',
      unlockStage: 70, price: 3800, pattern: 'imperial',
      colors: ['#DC142C', '#FFF8F0', '#FFD238'], spikeColor: '#FFF6E0', hornColor: '#FFD43B', splatterColor: '#FF3E6C'
    },
    {
      id: 'robot', name: '사이버 메카', tier: 'legend', emoji: '🤖',
      unlockStage: 75, price: 4200, pattern: 'armor',
      colors: ['#8B9BB0', '#38E0FF', '#28334A'], spikeColor: '#4DE2FF', hornColor: '#FF6B6B', splatterColor: '#38E0FF'
    },
    {
      id: 'bee', name: '로열 호넷', tier: 'legend', emoji: '🐝',
      unlockStage: 78, price: 4500, pattern: 'armor',
      colors: ['#FFC400', '#1E160C', '#FFF3B0'], spikeColor: '#FFE03D', hornColor: '#2A1E10', splatterColor: '#FFC400'
    },

    {
      id: 'goldrex', name: '골드 렉스 보스', tier: 'vip', emoji: '👑',
      unlockStage: 80, price: 5200, pattern: 'boss',
      colors: ['#A87414', '#E6BC42', '#FFF0B4'], spikeColor: '#FFE88A', hornColor: '#FFF0B4', splatterColor: '#FFD600'
    },
    {
      id: 'seraph', name: '황금 천사룡', tier: 'vip', emoji: '🪽',
      unlockStage: 84, price: 5800, pattern: 'angel',
      colors: ['#FFB703', '#FFF3B0', '#74C0FC'], spikeColor: '#FFFFFF', hornColor: '#FFD43B', splatterColor: '#FFD43B'
    },
    {
      id: 'omega', name: '오메가 신룡', tier: 'vip', emoji: '✨',
      unlockStage: 88, price: 6400, pattern: 'angel',
      colors: ['#33B5FF', '#FFFFFF', '#FFE066'], spikeColor: '#FFE066', hornColor: '#FFFFFF', splatterColor: '#33B5FF'
    },
    {
      id: 'bone', name: '본 타이탄', tier: 'vip', emoji: '💀',
      unlockStage: 90, price: 6800, pattern: 'ribs',
      colors: ['#EFE8DF', '#C7B8A8', '#783434'], spikeColor: '#FFF8F0', hornColor: '#FFFFFF', splatterColor: '#FFFFFF'
    },
    {
      id: 'ghost', name: '팬텀 고스트', tier: 'vip', emoji: '👻',
      unlockStage: 92, price: 7200, pattern: 'dots',
      colors: ['#F4F1FF', '#A288FF', '#FFFFFF'], spikeColor: '#D6C8FF', hornColor: '#FFD43B', splatterColor: '#D0C2FF'
    },
    {
      id: 'neon', name: '네온 사이버', tier: 'vip', emoji: '⚡',
      unlockStage: 95, price: 7800, pattern: 'tiger',
      colors: ['#16E08A', '#0B1A38', '#F72585'], spikeColor: '#FF4FD8', hornColor: '#4DE2FF', splatterColor: '#16E08A'
    },
    {
      id: 'heart', name: '로열 하트', tier: 'vip', emoji: '💖',
      unlockStage: 98, price: 8200, pattern: 'heart',
      colors: ['#FF4D94', '#FFFFFF', '#FFD6E8'], spikeColor: '#FFE066', hornColor: '#FFE066', splatterColor: '#FF5FA2'
    },
    {
      id: 'starry', name: '은하수 별밤', tier: 'vip', emoji: '🌟',
      unlockStage: 99, price: 8600, pattern: 'star',
      colors: ['#3338B0', '#FFE066', '#8CE8FF'], spikeColor: '#FFE066', hornColor: '#FFE066', splatterColor: '#5C5FE8'
    },
    {
      id: 'cosmic', name: '우주 대황제', tier: 'vip', emoji: '🪐',
      unlockStage: 100, price: 9900, pattern: 'star',
      colors: ['#8A2BE2', '#FFD43B', '#FF6BD6'], spikeColor: '#FFD43B', hornColor: '#FFFFFF', splatterColor: '#C04DFF'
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
    const rawStart = Math.round(bossLevel * (0.095 + t * 0.045));
    const startLv = id === 1 ? 1
      : id === 2 ? 8
      : id === 3 ? 22
      : id === 4 ? 45
      : id === 5 ? 75
      : Math.max(15, rawStart);
    const radius = Math.round((272 + t * 152 + more * 76) * 3);
    const huntSeconds = id === 1 ? 70 : Math.round(65 + t * 35);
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
    SKIN_TIERS,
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
