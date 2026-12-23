/**
 * upbit-api.js
 * 업비트 & 빗썸 Public API 및 전체 300+ 코인 마켓 매퍼
 */

const UpbitAPI = {
    koreanToSymbolMap: {
    "엑스알피": "XRP",
    "리플": "XRP",
    "이오스닥": "EOSDAC",
    "팝체인": "POPC",
    "비트코인에스브이": "BSV",
    "비트코인sv": "BSV",
    "소폰": "SOPH",
    "아스타": "ASTR",
    "너보스": "CKB",
    "비트코인": "BTC",
    "이더리움": "ETH",
    "솔라나": "SOL",
    "폴리곤": "POL",
    "매틱": "POL",
    "에이다": "ADA",

    "지오드넷": "GEOD",
    "왁스": "WAXP",
    "카브": "CARV",
    "리스크": "LSK",
    "제로지": "0G",
    "도그위프햇": "WIF",
    "오리진트레일": "TRAC",
    "보라": "BORA",
    "펀디엑스": "PUNDIX",
    "파로스": "PROS",
    "월드리버티파이낸셜유에스디": "USD1",
    "프롬": "PROM",
    "베이직어텐션토큰": "BAT",
    "헌트": "HUNT",
    "펏지펭귄": "PENGU",
    "파일코인": "FIL",
    "빔": "BEAM",
    "메타다오": "META2",
    "두들즈": "DOOD",
    "웨이브": "WAVES",
    "유에스디코인": "USDC",
    "무브먼트": "MOVE",
    "트리하우스": "TREE",
    "유에스디이": "USDE",
    "글로벌달러": "USDG",
    "휴미디파이": "WET",
    "테더": "USDT",
    "유에스디에스": "USDS",
    "더블제로": "2Z",
    "체인바운티": "BOUNTY",
    "카이토": "KAITO",
    "라이브피어": "LPT",
    "인터폴드": "FOLD",
    "블라스트": "BLAST",
    "이더파이": "ETHFI",
    "디카르고": "DKA",
    "앵커": "ANKR",
    "알고랜드": "ALGO",
    "시바이누": "SHIB",
    "스퀴드": "QUID",
    "유니스왑": "UNI",
    "바이오프로토콜": "BIO",
    "월드리버티파이낸셜": "WLFI",
    "슈퍼폼": "UP2",
    "토카막네트워크": "TOKAMAK",
    "스카이프로토콜": "SKY",
    "사이버": "CYBER",
    "시커": "SKR",
    "도지코인": "DOGE",
    "월드코인": "WLD",
    "페페": "PEPE",
    "헤데라": "HBAR",
    "카미노파이낸스": "KMNO",
    "비트코인캐시": "BCH",
    "뉴턴프로토콜": "NEWT",
    "세이": "SEI",
    "봉크": "BONK",
    "저스트": "JST",
    "에이브": "AAVE",
    "지토": "JTO",
    "주피터": "JUP",
    "베니스토큰": "VVV",
    "젠신": "AI",
    "파이버스": "PIEVERSE",
    "알트레이어": "ALT",
    "비쓰리": "B3",
    "솔레이어": "LAYER",
    "트론": "TRX",
    "파워렛저": "POWR",
    "오일러": "EUL",
    "코스모스": "ATOM",
    "아캄": "ARKM",
    "커브": "CRV",
    "크로노스": "CRO",
    "넥스페이스": "NXPC",
    "볼타": "A",
    "오피셜트럼프": "TRUMP",
    "신퓨처스": "F",
    "그래비티": "G",
    "셀로": "CELO",
    "에어로드롬파이낸스": "AERO",
    "크레딧코인": "CTC",
    "애니메코인": "ANIME",
    "앱토스": "APT",
    "모카네트워크": "MOCA",
    "에이피아이쓰리": "API3",
    "아하토큰": "AHT",
    "멀티버스엑스": "EGLD",
    "플루언트": "BLEND",
    "칼데라": "ERA",
    "폴리스웜": "NCT",
    "팔콘파이낸스": "FF",
    "플룸": "PLUME",
    "에스프레소": "ESP",
    "캔톤": "CC",
    "네오": "NEO",
    "이더리움클래식": "ETC",
    "아이오타": "IOTA",
    "아이오에스티": "IOST",
    "아카시네트워크": "AKT",
    "카우프로토콜": "COW",
    "버추얼프로토콜": "VIRTUAL",
    "리플유에스디": "RLUSD",
    "이더리움": "ETH",
    "아이큐": "IQ",
    "니어프로토콜": "NEAR",
    "레이븐코인": "RVN",
    "펄": "PRL",
    "어드벤처골드": "AGLD",
    "스페이스아이디": "ID",
    "아이오넷": "IO",
    "인피닛": "IN",
    "만트라": "MANTRA",
    "월러스": "WAL",
    "펜들": "PENDLE",
    "블러": "BLUR",
    "에이더블유이": "AWE",
    "쎄타토큰": "THETA",
    "엑셀라": "AXL",
    "히포프로토콜": "HP",
    "샌드박스": "SAND",
    "월렛커넥트": "WCT",
    "일드길드게임즈": "YGG",
    "엑시인피니티": "AXS",
    "아더": "ARDR",
    "매직에덴": "ME",
    "인튜이션": "TRUST",
    "소닉SVM": "SONIC",
    "아비트럼": "ARB",
    "폴리곤에코시스템토큰": "POL",
    "시빅": "CVC",
    "쓰레스홀드": "T",
    "아르키움": "ARX",
    "웜홀": "W",
    "아크": "ARK",
    "아반티스": "AVNT",
    "오원익스체인지": "O",
    "라그랑주": "LA",
    "하이퍼레인": "HYPER",
    "에이셔": "ATH",
    "라이터": "LIT",
    "타이코": "TAIKO",
    "리": "RE",
    "아발란체": "AVAX",
    "테더골드": "XAUT",
    "클리어풀": "CPOOL",
    "캡": "CAP",
    "이뮤터블엑스": "IMX",
    "시아코인": "SC",
    "인젝티브": "INJ",
    "엠블": "MVL",
    "하이브": "HIVE",
    "코박토큰": "CBK",
    "스텔라루멘": "XLM",
    "옵티미즘": "OP",
    "세이프": "SAFE",
    "골렘": "GLM",
    "슈퍼버스": "SUPER",
    "리네아": "LINEA",
    "데이터네트워크": "DATA",
    "커널다오": "KERNEL",
    "포켓네트워크": "POKT",
    "센티언트": "SENT",
    "바운드리스": "ZKC",
    "카이버네트워크": "KNC",
    "지케이패스": "ZKP",
    "바운스토큰": "AUCTION",
    "오덜리": "ORDER",
    "피르마체인": "FCT2",
    "메탈": "MTL",
    "비체인": "VET",
    "비트텐서": "TAO",
    "퀀텀": "QTUM",
    "썬더코어": "TT",
    "체인링크": "LINK",
    "엑스알피(리플)": "XRP",
    "칠리즈": "CHZ",
    "아스타": "ASTR",
    "지케이싱크": "ZK",
    "스토리지": "STORJ",
    "에테나": "ENA",
    "디센트럴랜드": "MANA",
    "오픈렛저": "OPEN",
    "피스네트워크": "PYTH",
    "이더리움네임서비스": "ENS",
    "더그래프": "GRT",
    "펌프펀": "PUMP",
    "테조스": "XTZ",
    "너보스": "CKB",
    "카바": "KAVA",
    "토시": "TOSHI",
    "롬바드": "BARD",
    "레이어제로": "ZRO",
    "레이디움": "RAY",
    "온도파이낸스": "ONDO",
    "제로엑스": "ZRX",
    "스테픈": "GMT",
    "쎄타퓨엘": "TFUEL",
    "센트리퓨즈": "CFG",
    "아즈텍": "AZTEC",
    "콘플럭스": "CFX",
    "플라즈마": "XPL",
    "자마": "ZAMA",
    "마스크네트워크": "MASK",
    "이유알코인": "EURC",
    "컴파운드": "COMP",
    "제타체인": "ZETA",
    "레드스톤": "RED",
    "셀레스티아": "TIA",
    "에이다": "ADA",
    "엘프": "ELF",
    "쑨": "SOON",
    "스팀": "STEEM",
    "헤이엘사": "ELSA",
    "스파크": "SPK",
    "소폰": "SOPH",
    "에스피엑스6900": "SPX",
    "메디블록": "MED",
    "1인치네트워크": "1INCH",
    "카타나": "KAT",
    "캣인어독스월드": "MEW",
    "오브스": "ORBS",
    "렌더토큰": "RENDER",
    "오르카": "ORCA",
    "베라체인": "BERA",
    "사인": "SIGN",
    "댑오에스": "DOS",
    "솔스티스": "SLX",
    "바나": "VANA",
    "폴카닷": "DOT",
    "디피니티브": "EDGE",
    "메테오라": "MET2",
    "무비블록": "MBL",
    "플루이드": "FLUID",
    "빅타임": "BIGTIME",
    "스테이터스네트워크토큰": "SNT",
    "솔라나": "SOL",
    "쿼크체인": "QKC",
    "디라이브": "DRV",
    "메타디움": "META",
    "아이리스": "IRYS",
    "사하라에이아이": "SAHARA",
    "밀크": "MLK",
    "비토르토큰": "VTHO",
    "카이트": "KITE",
    "미나": "MINA",
    "모멘텀": "MMT",
    "유에스디에이아이": "CHIP",
    "조라": "ZORA",
    "오닉스코인": "XCN",
    "가스": "GAS",
    "메가이더": "MEGA",
    "맨틀": "MNT",
    "모스코인": "MOC",
    "무뎅": "MOODENG",
    "이캐시": "XEC",
    "모나드": "MON",
    "모포": "MORPHO",
    "질리카": "ZIL",
    "게임빌드": "GAME2",
    "스택스": "STX",
    "플록": "FLOCK",
    "블록스트리트": "BSB",
    "서싱트": "PROVE",
    "비트코인에스브이": "BSV",
    "수이": "SUI",
    "메이플파이낸스": "SYRUP",
    "비트코인": "BTC",
    "바빌론": "BABY",
    "홀로월드에이아이": "HOLO",
    "미라네트워크": "MIRA",
    "썬": "SUN",
    "제로베이스": "ZBT",
    "온톨로지가스": "ONG",
    "비트토렌트": "BTT",
    "엔소": "ENSO",
    "문버드": "BIRB",
    "온톨로지": "ONT",
    "솜니아": "SOMI",
    "그래비티토큰": "GRVT",
    "딥북": "DEEP",
    "디파이앱": "HOME",
    "저트라": "STRAX",
    "인터넷컴퓨터": "ICP",
    "오픈그라디언트": "OPG",
    "브레비스": "BREV",
    "아이콘": "ICX",
    "폴리매쉬": "POLYX",
    "마스크": "MASK",
    "리플": "XRP",
    "스타크넷": "STRK",
    "플로키": "FLOKI",
    "플로우": "FLOW",
    "이오스": "EOS",
    "엔진코인": "ENJ",
    "1인치": "1INCH",
    "메이커": "MKR",
    "오픈캠퍼스": "EDU",
    "폴리곤": "POL",
    "폴리곤(POL)": "POL",
    "폴리곤(MATIC)": "POL",
    "매틱": "POL",
    "MATIC": "POL",
    "matic": "POL",
    "KRW-MATIC": "POL",
    "대한민국 원": "KRW",
    "원화": "KRW"
},
    knownKoreanNames: {
    "SOPH": "소폰",
    "GEOD": "지오드넷",
    "WAXP": "왁스",
    "CARV": "카브",
    "LSK": "리스크",
    "0G": "제로지",
    "WIF": "도그위프햇",
    "TRAC": "오리진트레일",
    "BORA": "보라",
    "PUNDIX": "펀디엑스",
    "PROS": "파로스",
    "USD1": "월드리버티파이낸셜유에스디",
    "PROM": "프롬",
    "BAT": "베이직어텐션토큰",
    "HUNT": "헌트",
    "PENGU": "펏지펭귄",
    "FIL": "파일코인",
    "BEAM": "빔",
    "META2": "메타다오",
    "DOOD": "두들즈",
    "WAVES": "웨이브",
    "USDC": "유에스디코인",
    "MOVE": "무브먼트",
    "TREE": "트리하우스",
    "USDE": "유에스디이",
    "USDG": "글로벌달러",
    "WET": "휴미디파이",
    "USDT": "테더",
    "USDS": "유에스디에스",
    "2Z": "더블제로",
    "BOUNTY": "체인바운티",
    "KAITO": "카이토",
    "LPT": "라이브피어",
    "FOLD": "인터폴드",
    "BLAST": "블라스트",
    "ETHFI": "이더파이",
    "DKA": "디카르고",
    "ANKR": "앵커",
    "ALGO": "알고랜드",
    "SHIB": "시바이누",
    "QUID": "스퀴드",
    "UNI": "유니스왑",
    "BIO": "바이오프로토콜",
    "WLFI": "월드리버티파이낸셜",
    "UP2": "슈퍼폼",
    "TOKAMAK": "토카막네트워크",
    "SKY": "스카이프로토콜",
    "CYBER": "사이버",
    "SKR": "시커",
    "DOGE": "도지코인",
    "WLD": "월드코인",
    "PEPE": "페페",
    "HBAR": "헤데라",
    "KMNO": "카미노파이낸스",
    "BCH": "비트코인캐시",
    "NEWT": "뉴턴프로토콜",
    "SEI": "세이",
    "BONK": "봉크",
    "JST": "저스트",
    "AAVE": "에이브",
    "JTO": "지토",
    "JUP": "주피터",
    "VVV": "베니스토큰",
    "AI": "젠신",
    "PIEVERSE": "파이버스",
    "ALT": "알트레이어",
    "B3": "비쓰리",
    "LAYER": "솔레이어",
    "TRX": "트론",
    "POWR": "파워렛저",
    "EUL": "오일러",
    "ATOM": "코스모스",
    "ARKM": "아캄",
    "CRV": "커브",
    "CRO": "크로노스",
    "NXPC": "넥스페이스",
    "A": "볼타",
    "TRUMP": "오피셜트럼프",
    "F": "신퓨처스",
    "G": "그래비티",
    "CELO": "셀로",
    "AERO": "에어로드롬파이낸스",
    "CTC": "크레딧코인",
    "ANIME": "애니메코인",
    "APT": "앱토스",
    "MOCA": "모카네트워크",
    "API3": "에이피아이쓰리",
    "AHT": "아하토큰",
    "EGLD": "멀티버스엑스",
    "BLEND": "플루언트",
    "ERA": "칼데라",
    "NCT": "폴리스웜",
    "FF": "팔콘파이낸스",
    "PLUME": "플룸",
    "ESP": "에스프레소",
    "CC": "캔톤",
    "NEO": "네오",
    "ETC": "이더리움클래식",
    "IOTA": "아이오타",
    "IOST": "아이오에스티",
    "AKT": "아카시네트워크",
    "COW": "카우프로토콜",
    "VIRTUAL": "버추얼프로토콜",
    "RLUSD": "리플유에스디",
    "ETH": "이더리움",
    "IQ": "아이큐",
    "NEAR": "니어프로토콜",
    "RVN": "레이븐코인",
    "PRL": "펄",
    "AGLD": "어드벤처골드",
    "ID": "스페이스아이디",
    "IO": "아이오넷",
    "IN": "인피닛",
    "MANTRA": "만트라",
    "WAL": "월러스",
    "PENDLE": "펜들",
    "BLUR": "블러",
    "AWE": "에이더블유이",
    "THETA": "쎄타토큰",
    "AXL": "엑셀라",
    "HP": "히포프로토콜",
    "SAND": "샌드박스",
    "WCT": "월렛커넥트",
    "YGG": "일드길드게임즈",
    "AXS": "엑시인피니티",
    "ARDR": "아더",
    "ME": "매직에덴",
    "TRUST": "인튜이션",
    "SONIC": "소닉SVM",
    "ARB": "아비트럼",
    "POL": "폴리곤에코시스템토큰",
    "CVC": "시빅",
    "T": "쓰레스홀드",
    "ARX": "아르키움",
    "W": "웜홀",
    "ARK": "아크",
    "AVNT": "아반티스",
    "O": "오원익스체인지",
    "LA": "라그랑주",
    "HYPER": "하이퍼레인",
    "ATH": "에이셔",
    "LIT": "라이터",
    "TAIKO": "타이코",
    "RE": "리",
    "AVAX": "아발란체",
    "XAUT": "테더골드",
    "CPOOL": "클리어풀",
    "CAP": "캡",
    "IMX": "이뮤터블엑스",
    "SC": "시아코인",
    "INJ": "인젝티브",
    "MVL": "엠블",
    "HIVE": "하이브",
    "CBK": "코박토큰",
    "XLM": "스텔라루멘",
    "OP": "옵티미즘",
    "SAFE": "세이프",
    "GLM": "골렘",
    "SUPER": "슈퍼버스",
    "LINEA": "리네아",
    "DATA": "데이터네트워크",
    "KERNEL": "커널다오",
    "POKT": "포켓네트워크",
    "SENT": "센티언트",
    "ZKC": "바운드리스",
    "KNC": "카이버네트워크",
    "ZKP": "지케이패스",
    "AUCTION": "바운스토큰",
    "ORDER": "오덜리",
    "FCT2": "피르마체인",
    "MTL": "메탈",
    "VET": "비체인",
    "TAO": "비트텐서",
    "QTUM": "퀀텀",
    "TT": "썬더코어",
    "LINK": "체인링크",
    "XRP": "엑스알피(리플)",
    "CHZ": "칠리즈",
    "ASTR": "아스타",
    "ZK": "지케이싱크",
    "STORJ": "스토리지",
    "ENA": "에테나",
    "MANA": "디센트럴랜드",
    "OPEN": "오픈렛저",
    "PYTH": "피스네트워크",
    "ENS": "이더리움네임서비스",
    "GRT": "더그래프",
    "PUMP": "펌프펀",
    "XTZ": "테조스",
    "CKB": "너보스",
    "KAVA": "카바",
    "TOSHI": "토시",
    "BARD": "롬바드",
    "ZRO": "레이어제로",
    "RAY": "레이디움",
    "ONDO": "온도파이낸스",
    "ZRX": "제로엑스",
    "GMT": "스테픈",
    "TFUEL": "쎄타퓨엘",
    "CFG": "센트리퓨즈",
    "AZTEC": "아즈텍",
    "CFX": "콘플럭스",
    "XPL": "플라즈마",
    "ZAMA": "자마",
    "MASK": "마스크네트워크",
    "EURC": "이유알코인",
    "COMP": "컴파운드",
    "ZETA": "제타체인",
    "RED": "레드스톤",
    "TIA": "셀레스티아",
    "ADA": "에이다",
    "ELF": "엘프",
    "SOON": "쑨",
    "STEEM": "스팀",
    "ELSA": "헤이엘사",
    "SPK": "스파크",
    "SOPH": "소폰",
    "SPX": "에스피엑스6900",
    "MED": "메디블록",
    "1INCH": "1인치네트워크",
    "KAT": "카타나",
    "MEW": "캣인어독스월드",
    "ORBS": "오브스",
    "RENDER": "렌더토큰",
    "ORCA": "오르카",
    "BERA": "베라체인",
    "SIGN": "사인",
    "DOS": "댑오에스",
    "SLX": "솔스티스",
    "VANA": "바나",
    "DOT": "폴카닷",
    "EDGE": "디피니티브",
    "MET2": "메테오라",
    "MBL": "무비블록",
    "FLUID": "플루이드",
    "BIGTIME": "빅타임",
    "SNT": "스테이터스네트워크토큰",
    "SOL": "솔라나",
    "QKC": "쿼크체인",
    "DRV": "디라이브",
    "META": "메타디움",
    "IRYS": "아이리스",
    "SAHARA": "사하라에이아이",
    "MLK": "밀크",
    "VTHO": "비토르토큰",
    "KITE": "카이트",
    "MINA": "미나",
    "MMT": "모멘텀",
    "CHIP": "유에스디에이아이",
    "ZORA": "조라",
    "XCN": "오닉스코인",
    "GAS": "가스",
    "MEGA": "메가이더",
    "MNT": "맨틀",
    "MOC": "모스코인",
    "MOODENG": "무뎅",
    "XEC": "이캐시",
    "MON": "모나드",
    "MORPHO": "모포",
    "ZIL": "질리카",
    "GAME2": "게임빌드",
    "STX": "스택스",
    "FLOCK": "플록",
    "BSB": "블록스트리트",
    "PROVE": "서싱트",
    "BSV": "비트코인에스브이",
    "SUI": "수이",
    "SYRUP": "메이플파이낸스",
    "BTC": "비트코인",
    "BABY": "바빌론",
    "HOLO": "홀로월드에이아이",
    "MIRA": "미라네트워크",
    "SUN": "썬",
    "ZBT": "제로베이스",
    "ONG": "온톨로지가스",
    "BTT": "비트토렌트",
    "ENSO": "엔소",
    "BIRB": "문버드",
    "ONT": "온톨로지",
    "SOMI": "솜니아",
    "GRVT": "그래비티토큰",
    "DEEP": "딥북",
    "HOME": "디파이앱",
    "STRAX": "저트라",
    "ICP": "인터넷컴퓨터",
    "OPG": "오픈그라디언트",
    "BREV": "브레비스",
    "ICX": "아이콘",
    "POLYX": "폴리매쉬",
    "STRK": "스타크넷",
    "FLOKI": "플로키",
    "FLOW": "플로우",
    "EOS": "이오스",
    "ENJ": "엔진코인",
    "MKR": "메이커",
    "EDU": "오픈캠퍼스",
    "KRW": "대한민국 원"
},
    marketInfoMap: {},
    isMarketInfoLoaded: false,

    lastMarketFetchTime: 0,

    initMarketInfo: async function () {
        if (this.isMarketInfoLoaded) return;
        // 내장 287개 공식 원화 마켓 및 300+ 한글 사전이 이미 탑재되어 있으므로 원격 호출 생략 (쿼터 절약)
        if (this.officialKrwMarkets && this.officialKrwMarkets.length > 50) {
            this.isMarketInfoLoaded = true;
            return;
        }
    },

    officialKrwMarkets: [
        'KRW-GEOD', 'KRW-WAXP', 'KRW-CARV', 'KRW-LSK', 'KRW-0G', 'KRW-WIF', 'KRW-TRAC', 'KRW-BORA', 'KRW-PUNDIX', 'KRW-PROS',
        'KRW-USD1', 'KRW-PROM', 'KRW-BAT', 'KRW-HUNT', 'KRW-PENGU', 'KRW-FIL', 'KRW-BEAM', 'KRW-META2', 'KRW-DOOD', 'KRW-WAVES',
        'KRW-USDC', 'KRW-MOVE', 'KRW-TREE', 'KRW-USDE', 'KRW-USDG', 'KRW-WET', 'KRW-USDT', 'KRW-USDS', 'KRW-2Z', 'KRW-BOUNTY',
        'KRW-KAITO', 'KRW-LPT', 'KRW-FOLD', 'KRW-BLAST', 'KRW-ETHFI', 'KRW-DKA', 'KRW-ANKR', 'KRW-ALGO', 'KRW-SHIB', 'KRW-QUID',
        'KRW-UNI', 'KRW-BIO', 'KRW-WLFI', 'KRW-UP2', 'KRW-TOKAMAK', 'KRW-SKY', 'KRW-CYBER', 'KRW-SKR', 'KRW-DOGE', 'KRW-WLD',
        'KRW-PEPE', 'KRW-HBAR', 'KRW-KMNO', 'KRW-BCH', 'KRW-NEWT', 'KRW-SEI', 'KRW-JST', 'KRW-AAVE', 'KRW-JTO', 'KRW-JUP',
        'KRW-VVV', 'KRW-AI', 'KRW-PIEVERSE', 'KRW-ALT', 'KRW-B3', 'KRW-LAYER', 'KRW-TRX', 'KRW-POWR', 'KRW-EUL', 'KRW-ATOM',
        'KRW-ARKM', 'KRW-CRV', 'KRW-CRO', 'KRW-NXPC', 'KRW-A', 'KRW-TRUMP', 'KRW-F', 'KRW-G', 'KRW-CELO', 'KRW-AERO',
        'KRW-CTC', 'KRW-ANIME', 'KRW-APT', 'KRW-MOCA', 'KRW-API3', 'KRW-AHT', 'KRW-EGLD', 'KRW-BLEND', 'KRW-ERA', 'KRW-NCT',
        'KRW-FF', 'KRW-CP', 'KRW-PLUME', 'KRW-ESP', 'KRW-CC', 'KRW-NEO', 'KRW-ETC', 'KRW-IOTA', 'KRW-IOST', 'KRW-AKT',
        'KRW-COW', 'KRW-VIRTUAL', 'KRW-RLUSD', 'KRW-ETH', 'KRW-IQ', 'KRW-NEAR', 'KRW-RVN', 'KRW-PRL', 'KRW-AGLD', 'KRW-ID',
        'KRW-IO', 'KRW-IN', 'KRW-MANTRA', 'KRW-WAL', 'KRW-PENDLE', 'KRW-BLUR', 'KRW-AWE', 'KRW-THETA', 'KRW-AXL', 'KRW-HP',
        'KRW-SAND', 'KRW-WCT', 'KRW-YGG', 'KRW-AXS', 'KRW-ARDR', 'KRW-ME', 'KRW-TRUST', 'KRW-SONIC', 'KRW-ARB', 'KRW-POL',
        'KRW-CVC', 'KRW-T', 'KRW-ARX', 'KRW-W', 'KRW-ARK', 'KRW-AVNT', 'KRW-O', 'KRW-LA', 'KRW-HYPER', 'KRW-ATH',
        'KRW-LIT', 'KRW-TAIKO', 'KRW-RE', 'KRW-AVAX', 'KRW-XAUT', 'KRW-CPOOL', 'KRW-CAP', 'KRW-IMX', 'KRW-SC', 'KRW-INJ',
        'KRW-MVL', 'KRW-HIVE', 'KRW-CBK', 'KRW-XLM', 'KRW-OP', 'KRW-SAFE', 'KRW-GLM', 'KRW-SUPER', 'KRW-LINEA', 'KRW-DATA',
        'KRW-KERNEL', 'KRW-POKT', 'KRW-SENT', 'KRW-ZKC', 'KRW-KNC', 'KRW-ZKP', 'KRW-AUCTION', 'KRW-ORDER', 'KRW-FCT2', 'KRW-MTL',
        'KRW-VET', 'KRW-TAO', 'KRW-QTUM', 'KRW-LINK', 'KRW-XRP', 'KRW-CHZ', 'KRW-ASTR', 'KRW-ZK', 'KRW-BFC', 'KRW-ENA',
        'KRW-MANA', 'KRW-OPEN', 'KRW-PYTH', 'KRW-ENS', 'KRW-GRT', 'KRW-PUMP', 'KRW-XTZ', 'KRW-CKB', 'KRW-KAVA', 'KRW-TOSHI',
        'KRW-BARD', 'KRW-ZRO', 'KRW-RAY', 'KRW-ONDO', 'KRW-ZRX', 'KRW-GMT', 'KRW-TFUEL', 'KRW-CFG', 'KRW-AZTEC', 'KRW-CFX',
        'KRW-XPL', 'KRW-ZAMA', 'KRW-MASK', 'KRW-EURC', 'KRW-COMP', 'KRW-ZETA', 'KRW-RED', 'KRW-TIA', 'KRW-ADA', 'KRW-ELF',
        'KRW-SOON', 'KRW-STEEM', 'KRW-ELSA', 'KRW-SPK', 'KRW-SOPH', 'KRW-SPX', 'KRW-MED', 'KRW-1INCH', 'KRW-KAT', 'KRW-MEW',
        'KRW-ORBS', 'KRW-RENDER', 'KRW-ORCA', 'KRW-BERA', 'KRW-SIGN', 'KRW-DOS', 'KRW-SLX', 'KRW-VANA', 'KRW-DOT', 'KRW-EDGE',
        'KRW-MET2', 'KRW-MBL', 'KRW-FLUID', 'KRW-BIGTIME', 'KRW-SNT', 'KRW-SOL', 'KRW-QKC', 'KRW-DRV', 'KRW-META', 'KRW-IRYS',
        'KRW-SAHARA', 'KRW-MLK', 'KRW-VTHO', 'KRW-KITE', 'KRW-MINA', 'KRW-MMT', 'KRW-CHIP', 'KRW-ZORA', 'KRW-XCN', 'KRW-GAS',
        'KRW-MEGA', 'KRW-MNT', 'KRW-MOC', 'KRW-MOODENG', 'KRW-XEC', 'KRW-MON', 'KRW-MORPHO', 'KRW-ZIL', 'KRW-GAME2', 'KRW-STX',
        'KRW-FLOCK', 'KRW-BSB', 'KRW-PROVE', 'KRW-BSV', 'KRW-SUI', 'KRW-SYRUP', 'KRW-BTC', 'KRW-BABY', 'KRW-HOLO', 'KRW-MIRA',
        'KRW-SUN', 'KRW-ZBT', 'KRW-ONG', 'KRW-BTT', 'KRW-ENSO', 'KRW-BIRB', 'KRW-ONT', 'KRW-SOMI', 'KRW-GRVT', 'KRW-DEEP',
        'KRW-HOME', 'KRW-STRAX', 'KRW-ICP', 'KRW-OPG', 'KRW-BREV', 'KRW-ICX', 'KRW-POLYX'
    ],

    getKrwMarkets: async function () {
        if (this.marketInfoMap && Object.keys(this.marketInfoMap).length > 50) {
            const m = Object.keys(this.marketInfoMap).filter(x => x.startsWith('KRW-'));
            if (m.length > 0) return m;
        }
        return this.officialKrwMarkets;
    },

    getStandardMarketInfo: function (input) {
        if (!input) return { symbol: '', market: '' };
        let str = String(input).trim();

        // Handle exchange prefix e.g. UPBIT:::KRW-BTC or BITHUMB:::ETH
        if (str.includes(':::')) {
            str = str.split(':::')[1].trim();
        }

        if (str === 'KRW' || str === '원화' || str === '대한민국 원') {
            return { symbol: 'KRW', market: 'KRW-KRW' };
        }

        const match = str.match(/\((.*?)\)/);
        if (match && match[1]) {
            str = match[1].trim();
        }

        if (str.includes('/')) {
            str = str.split('/')[0].trim();
        }

        if (str.startsWith('KRW-') || str.startsWith('BTC-') || str.startsWith('USDT-')) {
            const parts = str.split('-');
            const symbolCandidate = parts[1];
            if (this.koreanToSymbolMap[symbolCandidate]) {
                const sym = this.koreanToSymbolMap[symbolCandidate];
                return { symbol: sym, market: 'KRW-' + sym };
            }
            return { symbol: symbolCandidate.toUpperCase(), market: str.toUpperCase() };
        }

        if (this.koreanToSymbolMap[str]) {
            const sym = this.koreanToSymbolMap[str];
            return { symbol: sym, market: 'KRW-' + sym };
        }

        const upper = str.toUpperCase();
        return { symbol: upper, market: 'KRW-' + upper };
    },

    officialKrwMarkets: [
        "KRW-GEOD","KRW-WAXP","KRW-CARV","KRW-LSK","KRW-0G","KRW-WIF","KRW-TRAC","KRW-BORA",
        "KRW-PUNDIX","KRW-PROS","KRW-USD1","KRW-PROM","KRW-BAT","KRW-HUNT","KRW-PENGU","KRW-FIL",
        "KRW-BEAM","KRW-META2","KRW-DOOD","KRW-WAVES","KRW-USDC","KRW-MOVE","KRW-TREE","KRW-USDE",
        "KRW-USDG","KRW-WET","KRW-USDT","KRW-USDS","KRW-2Z","KRW-BOUNTY","KRW-KAITO","KRW-LPT",
        "KRW-FOLD","KRW-BLAST","KRW-ETHFI","KRW-DKA","KRW-ANKR","KRW-ALGO","KRW-SHIB","KRW-QUID",
        "KRW-UNI","KRW-BIO","KRW-WLFI","KRW-UP2","KRW-TOKAMAK","KRW-SKY","KRW-CYBER","KRW-SKR",
        "KRW-DOGE","KRW-WLD","KRW-PEPE","KRW-HBAR","KRW-KMNO","KRW-BCH","KRW-NEWT","KRW-SEI",
        "KRW-JST","KRW-AAVE","KRW-JTO","KRW-JUP","KRW-VVV","KRW-AI","KRW-PIEVERSE","KRW-ALT",
        "KRW-B3","KRW-LAYER","KRW-TRX","KRW-POWR","KRW-EUL","KRW-ATOM","KRW-ARKM","KRW-CRV",
        "KRW-CRO","KRW-NXPC","KRW-A","KRW-TRUMP","KRW-F","KRW-G","KRW-CELO","KRW-AERO",
        "KRW-CTC","KRW-ANIME","KRW-APT","KRW-MOCA","KRW-API3","KRW-AHT","KRW-EGLD","KRW-BLEND",
        "KRW-ERA","KRW-NCT","KRW-FF","KRW-CP","KRW-PLUME","KRW-ESP","KRW-CC","KRW-NEO",
        "KRW-ETC","KRW-IOTA","KRW-IOST","KRW-AKT","KRW-COW","KRW-VIRTUAL","KRW-RLUSD","KRW-ETH",
        "KRW-IQ","KRW-NEAR","KRW-RVN","KRW-PRL","KRW-AGLD","KRW-ID","KRW-IO","KRW-IN",
        "KRW-MANTRA","KRW-WAL","KRW-PENDLE","KRW-BLUR","KRW-AWE","KRW-THETA","KRW-AXL","KRW-HP",
        "KRW-SAND","KRW-WCT","KRW-YGG","KRW-AXS","KRW-ARDR","KRW-ME","KRW-TRUST","KRW-SONIC",
        "KRW-ARB","KRW-POL","KRW-CVC","KRW-T","KRW-ARX","KRW-W","KRW-ARK","KRW-AVNT",
        "KRW-O","KRW-LA","KRW-HYPER","KRW-ATH","KRW-LIT","KRW-TAIKO","KRW-RE","KRW-AVAX",
        "KRW-XAUT","KRW-CPOOL","KRW-CAP","KRW-IMX","KRW-SC","KRW-INJ","KRW-MVL","KRW-HIVE",
        "KRW-CBK","KRW-XLM","KRW-OP","KRW-SAFE","KRW-GLM","KRW-SUPER","KRW-LINEA","KRW-DATA",
        "KRW-KERNEL","KRW-POKT","KRW-SENT","KRW-ZKC","KRW-KNC","KRW-ZKP","KRW-AUCTION","KRW-ORDER",
        "KRW-FCT2","KRW-MTL","KRW-VET","KRW-TAO","KRW-QTUM","KRW-LINK","KRW-XRP","KRW-CHZ",
        "KRW-ASTR","KRW-ZK","KRW-BFC","KRW-ENA","KRW-MANA","KRW-OPEN","KRW-PYTH","KRW-ENS",
        "KRW-GRT","KRW-PUMP","KRW-XTZ","KRW-CKB","KRW-KAVA","KRW-TOSHI","KRW-BARD","KRW-ZRO",
        "KRW-RAY","KRW-ONDO","KRW-ZRX","KRW-GMT","KRW-TFUEL","KRW-CFG","KRW-AZTEC","KRW-CFX",
        "KRW-XPL","KRW-ZAMA","KRW-MASK","KRW-EURC","KRW-COMP","KRW-ZETA","KRW-RED","KRW-TIA",
        "KRW-ADA","KRW-ELF","KRW-SOON","KRW-STEEM","KRW-ELSA","KRW-SPK","KRW-SOPH","KRW-SPX",
        "KRW-MED","KRW-1INCH","KRW-KAT","KRW-MEW","KRW-ORBS","KRW-RENDER","KRW-ORCA","KRW-BERA",
        "KRW-SIGN","KRW-DOS","KRW-SLX","KRW-VANA","KRW-DOT","KRW-EDGE","KRW-MET2","KRW-MBL",
        "KRW-FLUID","KRW-BIGTIME","KRW-SNT","KRW-SOL","KRW-QKC","KRW-DRV","KRW-META","KRW-IRYS",
        "KRW-SAHARA","KRW-MLK","KRW-VTHO","KRW-KITE","KRW-MINA","KRW-MMT","KRW-CHIP","KRW-ZORA",
        "KRW-XCN","KRW-GAS","KRW-MEGA","KRW-MNT","KRW-MOC","KRW-MOODENG","KRW-XEC","KRW-MON",
        "KRW-MORPHO","KRW-ZIL","KRW-GAME2","KRW-STX","KRW-FLOCK","KRW-BSB","KRW-PROVE","KRW-BSV",
        "KRW-SUI","KRW-SYRUP","KRW-BTC","KRW-BABY","KRW-HOLO","KRW-MIRA","KRW-SUN","KRW-ZBT",
        "KRW-ONG","KRW-BTT","KRW-ENSO","KRW-BIRB","KRW-ONT","KRW-SOMI","KRW-GRVT","KRW-DEEP",
        "KRW-HOME","KRW-STRAX","KRW-ICP","KRW-OPG","KRW-BREV","KRW-ICX","KRW-POLYX"
    ],

    getKrwMarkets: async function () {
        if (this.officialKrwMarkets && this.officialKrwMarkets.length > 50) {
            return this.officialKrwMarkets;
        }
        if (this.knownKoreanNames) {
            return Object.keys(this.knownKoreanNames).map(s => 'KRW-' + s);
        }
        return [];
    },

    getKoreanName: function (marketOrSymbol) {
        if (!marketOrSymbol) return '';
        const { symbol, market } = this.getStandardMarketInfo(marketOrSymbol);
        if (symbol === 'KRW') return '대한민국 원';
        if (this.marketInfoMap && this.marketInfoMap[market]) return this.marketInfoMap[market].koreanName;
        if (this.knownKoreanNames && this.knownKoreanNames[symbol]) return this.knownKoreanNames[symbol];
        return symbol;
    },

    fallbackPrices: {
        'BTC': 106145000, 'ETH': 3280000, 'SOL': 137400, 'XRP': 1854, 'DOGE': 112,
        'ADA': 275, 'AVAX': 35600, 'DOT': 5200, 'MATIC': 420, 'POL': 420,
        'LINK': 19200, 'NEAR': 4800, 'TRX': 240, 'ETC': 24500, 'SUI': 2550,
        'APT': 7900, 'SEI': 380, 'SHIB': 0.019, 'PEPE': 0.012, 'WLD': 2150,
        'RENDER': 6200, 'ATOM': 5800, 'ALGO': 175, 'XLM': 130, 'SAND': 340,
        'MANA': 380, 'AXS': 5800, 'FLOW': 780, 'EOS': 680, 'ENJ': 190,
        'HBAR': 95, 'CRO': 72.0, 'STX': 2100, 'VET': 28, 'ICP': 10500,
        'TIA': 6200, 'INJ': 24000, 'BLUR': 220, 'MINA': 580, 'KAVA': 480,
        'CHZ': 78, 'AAVE': 175000, 'UNI': 9200, 'IMX': 1750, 'GALA': 25,
        'OP': 1850, 'ARB': 680, 'CELO': 720, 'QTUM': 3200, 'NEO': 13800,
        'GAS': 4100, 'ONT': 240, 'ONG': 380, 'IOST': 8.8, 'THETA': 1550,
        'TFUEL': 72, 'ZIL': 20, 'KAIA': 170, 'KLAY': 170, 'MEW': 8.8,
        'BONK': 0.024, 'WIF': 2600, 'FLOKI': 0.19, 'TON': 6800, 'ONDO': 1080,
        'PENDLE': 4800, 'JUP': 1080, 'PYTH': 410, 'ENA': 620, 'STRK': 490,
        'TAO': 510000, 'FET': 1350, 'GRT': 240, 'AR': 21500, 'FIL': 4800,
        'SOPH': 11.4, 'QKC': 4.02, 'WAVES': 383
    },

    _dynamicPrices: null,
    _snapshotPrices: null,
    _fallbackStatus: {
        isStale: false,
        source: 'live', // 'live' | 'bithumb' | 'snapshot' | 'cache'
        message: ''
    },

    // 15분 TTL (15 * 60 * 1000 = 900,000ms) 초과 시 Stale 처리
    CACHE_TTL_MS: 15 * 60 * 1000,

    getFallbackPrice: function(symbol) {
        if (!symbol) return 0;
        const sym = symbol.toUpperCase();

        // 1순위: 빗썸 실시간 시세가 이미 메모리에 로드되어 있는 경우 즉시 실시간 교차 활용
        if (this._cachedTickerMap) {
            const bKey = 'BITHUMB:::' + sym;
            const bKeyKrw = 'BITHUMB:::KRW-' + sym;
            const bEntry = this._cachedTickerMap[bKey] || this._cachedTickerMap[bKeyKrw] || this._cachedTickerMap[sym];
            if (bEntry && bEntry.tradePrice > 0) {
                this._fallbackStatus = { isStale: false, source: 'bithumb', message: '빗썸 실시간 시세 교차 연동' };
                return bEntry.tradePrice;
            }
        }

        // 2순위: 중앙 서버리스 스냅샷 데이터 확인 (data/macro-indicators.json 내 cryptoSnapshot)
        if (this._snapshotPrices && this._snapshotPrices[sym] && this._snapshotPrices[sym].price > 0) {
            const snap = this._snapshotPrices[sym];
            const age = Date.now() - (snap.timestamp || 0);
            if (age < 24 * 60 * 60 * 1000) { // 24시간 이내의 공인 일일 스냅샷
                this._fallbackStatus = { isStale: true, source: 'snapshot', message: '공인 일일 스냅샷 시세' };
                return snap.price;
            }
        }

        // 3순위: localStorage 동적 캐시 (단, 15분 TTL 이내의 신선한 데이터만 엄격히 인정)
        if (!this._dynamicPrices) {
            this._dynamicPrices = {};
            try {
                const stored = localStorage.getItem('upbit_dynamic_fallback_prices');
                if (stored) this._dynamicPrices = JSON.parse(stored) || {};
            } catch(e) {}
        }

        if (this._dynamicPrices && this._dynamicPrices[sym]) {
            const entry = this._dynamicPrices[sym];
            const price = typeof entry === 'object' ? entry.price : entry;
            const timestamp = typeof entry === 'object' ? entry.timestamp : 0;
            const age = Date.now() - timestamp;

            // 15분 이내의 신선한 캐시만 허용
            if (timestamp > 0 && age < this.CACHE_TTL_MS && price > 0) {
                const minsAgo = Math.max(1, Math.round(age / 60000));
                this._fallbackStatus = { isStale: true, source: 'cache', message: `최근 ${minsAgo}분 전 캐시 시세` };
                return price;
            }
        }

        // 4순위: 15분이 경과한 만료 데이터 또는 알 수 없는 종목은 0 반환 (과거 데이터 왜곡 차단)
        this._fallbackStatus = { isStale: true, source: 'none', message: '실시간 시세 수신 대기중' };
        return 0;
    },

    saveDynamicPrice: function(symbol, price) {
        if (!symbol || !price || price <= 0) return;
        const sym = symbol.toUpperCase();
        if (!this._dynamicPrices) {
            this._dynamicPrices = {};
            try {
                const stored = localStorage.getItem('upbit_dynamic_fallback_prices');
                if (stored) this._dynamicPrices = JSON.parse(stored) || {};
            } catch(e) {}
        }
        // 가격과 함께 기록 시점(timestamp)을 반드시 저장하여 TTL 검증 지원
        this._dynamicPrices[sym] = {
            price: price,
            timestamp: Date.now()
        };
        if (!this._saveDynamicTimer) {
            this._saveDynamicTimer = setTimeout(() => {
                this._saveDynamicTimer = null;
                try {
                    localStorage.setItem('upbit_dynamic_fallback_prices', JSON.stringify(this._dynamicPrices));
                } catch(e) {}
            }, 5000);
        }
    },

    // 중앙 서버리스 스냅샷 비동기 백그라운드 프리로드
    loadServerlessSnapshot: async function() {
        if (this._snapshotPrices) return;
        try {
            const res = await fetch('data/macro-indicators.json');
            if (res.ok) {
                const data = await res.json();
                if (data && data.indicators && data.indicators.cryptoSnapshot) {
                    this._snapshotPrices = data.indicators.cryptoSnapshot;
                }
            }
        } catch(e) {}
    },

    _cachedTickerMap: null,
    _lastTickerFetchTime: 0,
    _inFlightTickerPromise: null,

    fetchTickers: async function (markets) {
        if (this._inFlightTickerPromise) {
            return this._inFlightTickerPromise;
        }
        this._inFlightTickerPromise = this._doFetchTickers(markets)
            .finally(() => {
                this._inFlightTickerPromise = null;
            });
        return this._inFlightTickerPromise;
    },

    _doFetchTickers: async function (markets) {
        // 단일 배치 요청 시 항상 287개 공식 전 종목을 일괄 수신 (모듈 간 레이스 컨디션 및 7개 부분 수신 완벽 차단)
        const targetMarkets = (this.officialKrwMarkets && this.officialKrwMarkets.length > 50)
            ? this.officialKrwMarkets
            : (markets || []);
        const krwMarkets = targetMarkets
            .map(m => (this.getStandardMarketInfo ? this.getStandardMarketInfo(m).market : (typeof m === 'string' ? (m.startsWith('KRW-') ? m : 'KRW-' + m) : m.market)))
            .filter(m => m && m !== 'KRW-KRW' && m !== 'KRW')
            .filter((v, i, a) => a.indexOf(v) === i);

        if (krwMarkets.length === 0) return this._cachedTickerMap || {};

        // 2. 메모리 캐시 확인: 유효한 전 종목 캐시가 20초 이내에 있으면 즉시 반환
        if (this._cachedTickerMap && Object.keys(this._cachedTickerMap).length > 50 && (Date.now() - this._lastTickerFetchTime < 20000)) {
            return this._cachedTickerMap;
        }

        // 3. 탭/창 간 공유 캐시(localStorage) 확인: 최근 30초 이내 저장된 유효 티커가 있으면 네트워크 호출 생략 (분당 6회 쿼터 완벽 보호)
        try {
            const stored = localStorage.getItem('UPBIT_PERSISTENT_TICKERS');
            if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed && parsed.tickers && Object.keys(parsed.tickers).length > 50) {
                    const age = Date.now() - (parsed.time || 0);
                    if (age < 30000) {
                        this._cachedTickerMap = parsed.tickers;
                        this._lastTickerFetchTime = parsed.time;
                        return this._cachedTickerMap;
                    }
                }
            }
        } catch (e) {}

        const tickerMap = {};

        // 4. Upbit 실시간 Ticker API 호출 (전 종목 단일 고속 요청 -> Origin 쿼터 1회만 소비)
        try {
            let upbitMarkets = krwMarkets.filter(m => typeof m === 'string' && m.startsWith('KRW-'));
            if (upbitMarkets.length === 0) {
                upbitMarkets = this.officialKrwMarkets || krwMarkets;
            }

            // Upbit 404 방지: 공식 지원 마켓 목록 기준 필터링
            if (this.officialKrwMarkets && this.officialKrwMarkets.length > 0) {
                const officialSet = new Set(this.officialKrwMarkets);
                const filtered = upbitMarkets.filter(m => officialSet.has(m));
                if (filtered.length > 0) upbitMarkets = filtered;
            }

            if (upbitMarkets.length > 0) {
                const parseItem = (item) => {
                    if (!item || !item.market) return;
                    const tradeP = parseFloat(item.trade_price);
                    const krwVolumeToday = parseFloat(item.acc_trade_price || 0);
                    const krwVolume24h = parseFloat(item.acc_trade_price_24h || 0);
                    const coinVolumeToday = parseFloat(item.acc_trade_volume || 0);
                    const coinVolume24h = parseFloat(item.acc_trade_volume_24h || 0);
                    const finalVolToday = krwVolumeToday > 0 ? krwVolumeToday : (coinVolumeToday * tradeP);
                    const finalVol24h = krwVolume24h > 0 ? krwVolume24h : (coinVolume24h * tradeP);
                    const entry = {
                        tradePrice: tradeP,
                        signedChangeRate: parseFloat(item.signed_change_rate || 0),
                        accTradeVolume: finalVolToday,
                        accTradePrice: finalVolToday,
                        accTradeVolume24h: finalVol24h,
                        accTradePrice24h: finalVol24h,
                        highPrice: parseFloat(item.high_price || item.trade_price),
                        lowPrice: parseFloat(item.low_price || item.trade_price),
                        openingPrice: parseFloat(item.opening_price || item.trade_price),
                        timestamp: item.timestamp,
                        isUpbit: true
                    };
                    tickerMap[item.market] = entry;
                    const sym = item.market.replace('KRW-', '');
                    tickerMap[sym] = entry;
                    tickerMap['KRW-' + sym] = entry;
                    tickerMap['UPBIT:::' + item.market] = entry;
                    this.saveDynamicPrice(sym, entry.tradePrice);
                };

                // 단일 요청으로 현재 상장된 공식 KRW 전 종목 일괄 수신 (상폐 종목 404 에러 원천 차단)
                let cRes = await fetch('https://api.upbit.com/v1/ticker/all?quote_currencies=KRW');
                if (!cRes.ok) {
                    const joined = upbitMarkets.join(',');
                    cRes = await fetch('https://api.upbit.com/v1/ticker?markets=' + joined);
                }
                if (cRes.ok) {
                    const cJson = await cRes.json();
                    if (Array.isArray(cJson)) cJson.forEach(parseItem);
                } else {
                    console.warn(`Upbit ticker 단일 응답 상태: ${cRes.status}, 요청 종목 대상 재시도 수행`);
                    // 만약 신규 상장폐지/코드 불일치로 404 발생 시, 실제 보유/요청된 마켓 목록으로 즉시 재시도
                    if (markets && markets.length > 0) {
                        const fallbackMarkets = markets
                            .map(m => (this.getStandardMarketInfo ? this.getStandardMarketInfo(m).market : (typeof m === 'string' ? (m.startsWith('KRW-') ? m : 'KRW-' + m) : m.market)))
                            .filter(m => m && m.startsWith('KRW-'))
                            .filter((v, i, a) => a.indexOf(v) === i);
                        if (fallbackMarkets.length > 0) {
                            try {
                                const retryRes = await fetch('https://api.upbit.com/v1/ticker?markets=' + fallbackMarkets.join(','));
                                if (retryRes.ok) {
                                    const retryJson = await retryRes.json();
                                    if (Array.isArray(retryJson)) retryJson.forEach(parseItem);
                                }
                            } catch(e) {}
                        }
                    }
                }
            }
        } catch (err) {
            console.warn('업비트 시세 조회 네트워크 폴백:', err);
        }

        // 4-1. 빗썸 실시간 시세 API 병합 (Bithumb 거래 코인 및 빗썸 전용 종목 시세 완벽 연동)
        try {
            const bRes = await fetch('https://api.bithumb.com/public/ticker/ALL_KRW');
            if (bRes.ok) {
                const bData = await bRes.json();
                if (bData && bData.status === '0000' && bData.data) {
                    const bDataObj = bData.data;
                    Object.keys(bDataObj).forEach(sym => {
                        if (sym === 'date') return;
                        const item = bDataObj[sym];
                        if (!item || !item.closing_price) return;
                        const tradeP = parseFloat(item.closing_price);
                        const rate = parseFloat(item.fluctate_rate_24H || 0) / 100;
                        const vol24h = parseFloat(item.acc_trade_value_24H || 0);
                        const bEntry = {
                            tradePrice: tradeP,
                            signedChangeRate: rate,
                            accTradeVolume: parseFloat(item.acc_trade_value || vol24h),
                            accTradePrice: parseFloat(item.acc_trade_value || vol24h),
                            accTradeVolume24h: vol24h,
                            accTradePrice24h: vol24h,
                            highPrice: parseFloat(item.max_price || tradeP),
                            lowPrice: parseFloat(item.min_price || tradeP),
                            openingPrice: parseFloat(item.opening_price || tradeP),
                            timestamp: Date.now(),
                            isBithumb: true
                        };
                        tickerMap['BITHUMB:::' + sym] = bEntry;
                        tickerMap['BITHUMB:::KRW-' + sym] = bEntry;
                        if (!tickerMap['KRW-' + sym]) {
                            tickerMap['KRW-' + sym] = bEntry;
                            tickerMap[sym] = bEntry;
                        }
                    });
                }
            }
        } catch (bErr) {
            console.warn('빗썸 시세 수신 오류 (무시 가능):', bErr.message);
        }

        // 5. 신규 데이터 수신 시 기존 메모리 캐시와 누적 병합(Cumulative merge) 갱신
        if (Object.keys(tickerMap).length > 50) {
            this._cachedTickerMap = { ...(this._cachedTickerMap || {}), ...tickerMap };
            this._lastTickerFetchTime = Date.now();
            // localStorage 영구 저장 (탭 전환/리로드 후에도 데이터 보존)
            try {
                localStorage.setItem('UPBIT_PERSISTENT_TICKERS', JSON.stringify({
                    time: Date.now(),
                    tickers: this._cachedTickerMap
                }));
            } catch (e) {}
            return this._cachedTickerMap;
        }

        // 6. 수신 실패 시 메모리 캐시 우선 반환
        if (this._cachedTickerMap && Object.keys(this._cachedTickerMap).length > 20) {
            return this._cachedTickerMap;
        }

        // 7. 메모리 캐시도 없으면 localStorage 영구 저장 데이터 복구 (단, 15분 TTL 엄격 준수)
        try {
            const stored = localStorage.getItem('UPBIT_PERSISTENT_TICKERS');
            if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed && parsed.tickers && Object.keys(parsed.tickers).length > 50) {
                    const cacheAge = Date.now() - (parsed.time || 0);
                    if (cacheAge < this.CACHE_TTL_MS) {
                        const mins = Math.max(1, Math.round(cacheAge / 60000));
                        console.warn(`[UpbitAPI] 실시간 통신 지연 - 최근 ${mins}분 전 유효 캐시로 안전 복구:`, Object.keys(parsed.tickers).length, '개');
                        this._cachedTickerMap = parsed.tickers;
                        return this._cachedTickerMap;
                    } else {
                        console.warn('[UpbitAPI] 로컬 캐시 만료 (15분 초과) - 왜곡 방지를 위해 과거 데이터 폐기');
                    }
                }
            }
        } catch (e) {}

        // 8. 백그라운드 서버리스 스냅샷 트리거
        if (!this._snapshotPrices) {
            this.loadServerlessSnapshot();
        }

        return tickerMap;
    },

    fetchCandles: async function (marketOrSymbol, candleType = 'days', count = 200, to = '') {
        const { symbol, market } = this.getStandardMarketInfo(marketOrSymbol);
        if (!symbol || symbol === 'KRW') return [];

        let url = 'https://api.upbit.com/v1/candles/' + candleType + '?market=' + encodeURIComponent(market) + '&count=' + count;
        if (to) {
            let toParam = to.includes(' ') ? to.replace(' ', 'T') + '+09:00' : to;
            url += '&to=' + encodeURIComponent(toParam);
        }

        try {
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    return data.reverse().map(c => ({
                        time: c.candle_date_time_kst.replace('T', ' '),
                        date: c.candle_date_time_kst.split('T')[0],
                        open: c.opening_price,
                        high: c.high_price,
                        low: c.low_price,
                        close: c.trade_price,
                        volume: c.candle_acc_trade_volume,
                        price: c.trade_price,
                        timestamp: new Date(c.candle_date_time_kst).getTime()
                    }));
                }
            }
        } catch (err) {
            console.warn('업비트 캔들 API 실패 (' + market + '), 빗썸 API로 폴백 시도');
        }

        try {
            let bithumbInterval = '24h';
            if (candleType === 'minutes/1') bithumbInterval = '1m';
            else if (candleType === 'minutes/3') bithumbInterval = '3m';
            else if (candleType === 'minutes/5') bithumbInterval = '5m';
            else if (candleType === 'minutes/10') bithumbInterval = '10m';
            else if (candleType === 'minutes/30') bithumbInterval = '30m';
            else if (candleType === 'minutes/60') bithumbInterval = '1h';
            else if (candleType === 'minutes/240') bithumbInterval = '6h';

            const bRes = await fetch('https://api.bithumb.com/public/candlestick/' + encodeURIComponent(symbol) + '_KRW/' + bithumbInterval);
            if (bRes.ok) {
                const bData = await bRes.json();
                if (bData && bData.status === '0000' && Array.isArray(bData.data)) {
                    return bData.data.slice(-count).map(row => {
                        const d = new Date(Number(row[0]));
                        const timeStr = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0') + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0') + ':00';
                        return {
                            time: timeStr,
                            date: timeStr.split(' ')[0],
                            open: parseFloat(row[1]),
                            close: parseFloat(row[2]),
                            high: parseFloat(row[3]),
                            low: parseFloat(row[4]),
                            volume: parseFloat(row[5]),
                            price: parseFloat(row[2]),
                            timestamp: Number(row[0])
                        };
                    });
                }
            }
        } catch (err) {}

        return [];
    },

    enrichCoinSummariesWithTickers: function (coinSummaries, tickerMap = {}) {
        let totalCurrentValue = 0;
        let totalUnrealizedProfit = 0;

        (coinSummaries || []).forEach(coin => {
            const market = coin.market || (coin.coinSymbol ? 'KRW-' + coin.coinSymbol : '');
            const symbol = (coin.coinSymbol || (coin.market ? coin.market.replace('KRW-', '') : '')).toUpperCase();
            const isBithumb = coin.exchange === 'BITHUMB' || (coin.market && coin.market.includes('BITHUMB'));
            const ticker = (isBithumb ? (tickerMap['BITHUMB:::' + symbol] || tickerMap['BITHUMB:::KRW-' + symbol] || tickerMap['BITHUMB:::' + market]) : null) ||
                           tickerMap[market] || tickerMap[symbol] || tickerMap['KRW-' + symbol] ||
                           (coin.market ? tickerMap[coin.market] : null) ||
                           (coin.coinSymbol ? tickerMap[coin.coinSymbol] : null);

            coin.koreanName = this.getKoreanName(market || coin.market || coin.coinSymbol);

            const hQty = parseFloat(coin.holdingQty) || 0;
            const hCost = parseFloat(coin.holdingCost) || 0;

            let livePrice = 0;
            let change24hVal = 0;

            let priceSource = 'live';
            let priceStatusText = '';

            if (ticker && ticker.tradePrice > 0) {
                livePrice = ticker.tradePrice;
                change24hVal = (ticker.signedChangeRate || 0) * 100;
                priceSource = ticker.isBithumb ? 'bithumb' : 'upbit';
            } else if (parseFloat(coin.currentPrice) > 0 && parseFloat(coin.currentPrice) !== parseFloat(coin.avgBuyPrice)) {
                livePrice = parseFloat(coin.currentPrice);
                priceSource = 'recent';
            } else if (this.getFallbackPrice(symbol)) {
                livePrice = this.getFallbackPrice(symbol);
                change24hVal = 0;
                priceSource = this._fallbackStatus?.source || 'fallback';
                priceStatusText = this._fallbackStatus?.message || '';
            } else if (parseFloat(coin.avgBuyPrice) > 0) {
                livePrice = parseFloat(coin.avgBuyPrice);
                change24hVal = 0;
                priceSource = 'avg_buy';
                priceStatusText = '매수가 대체 (실시간 수신 대기)';
            }

            coin.currentPrice = livePrice;
            coin.change24h = change24hVal;
            coin.priceSource = priceSource;
            coin.priceStatusText = priceStatusText;

            if (hQty > 1e-8 && livePrice > 0 && (hQty * livePrice >= 50)) {
                coin.currentValue = hQty * livePrice;
                coin.unrealizedProfit = coin.currentValue - hCost;
                coin.unrealizedRoi = hCost > 0 ? (coin.unrealizedProfit / hCost) * 100 : 0;
                totalCurrentValue += coin.currentValue;
                totalUnrealizedProfit += coin.unrealizedProfit;
            } else {
                coin.holdingQty = 0;
                coin.holdingCost = 0;
                coin.currentValue = 0;
                coin.unrealizedProfit = 0;
                coin.unrealizedRoi = 0;
            }

            if (coin.currentPrice > 0) {
                coin.gainedCoinQty = (coin.realizedProfit || 0) / coin.currentPrice;
                coin.gainedCoinRoi = (coin.totalBuyQty || 0) > 0 ? (coin.gainedCoinQty / coin.totalBuyQty) * 100 : 0;
            }
        });

        return { coinSummaries, totalCurrentValue, totalUnrealizedProfit };
    }
};

if (typeof window !== 'undefined') {
    window.UpbitAPI = UpbitAPI;
}
if (typeof globalThis !== 'undefined') {
    globalThis.UpbitAPI = UpbitAPI;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = UpbitAPI;
}
