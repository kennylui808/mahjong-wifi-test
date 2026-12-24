const rows=[
['Tokyo Rooftops','東京天台','Spider Man','蜘蛛男','shocker','city','#4699ed','#b7ebff','#b94e3b'],
['Yokohama Harbor','橫濱港','Bat Man','蝙蝠男','shocker','harbor','#1e4c77','#eaba91','#a05839'],
['Shinjuku Nights','新宿夜城','Ikadevil','魷魚惡魔','shocker','city','#18274e','#704e9e','#764439'],
['Tokyo Industrial District','東京工業區','Garagaranda','加拉加蘭達','shocker','factory','#384e60','#d7a278','#8d6b46'],
['Kyoto Temple Street','京都寺町','Scissors Jaguar','剪刀美洲豹','destron','temple','#629cbb','#e9d8a4','#8e3f32'],
['Lake Biwa','琵琶湖','Kame Bazooka','龜怪人','destron','lake','#71a1cb','#d8f4e5','#63714a'],
['Nara Forest','奈良森林','Sai Tank','犀牛坦克','destron','forest','#368a8b','#f8e6a4','#786549'],
['Osaka Castle','大阪城','Marshal Armor','鎧甲元帥','destron','temple','#4665a4','#ffc8a0','#715447'],
['Kobe Port','神戶港','Apollo Geist','阿波羅蓋斯特','god','harbor','#438bbb','#a0d7ea','#778593'],
['Mt. Fuji Base','富士山基地','King Dark','黑暗大王','god','mountain','#7cb2df','#eff7ff','#677b82'],
['Yakushima Forest','屋久島森林','Snake Beastman','蛇獸人','gedon','forest','#266b5c','#c7e49c','#745f38'],
['Kagoshima Volcano','鹿兒島火山','Dobsonfly Beastman','蛇蛉獸人','gedon','mountain','#63385b','#ffb061','#53484e'],
['Okinawa Ruins','沖繩遺跡','Ten-Faced Demon Gorgos','十面鬼','gedon','temple','#258998','#f5d593','#856b45'],
['Izu Coast','伊豆海岸','Emperor Zero','零大帝','garanda','lake','#1e5e93','#eed0b6','#8c7366'],
['Nagoya City','名古屋市','Hundred-Eyed Titan','百目泰坦','black','city','#2d3b71','#feac7a','#70506f'],
['Hiroshima Factory','廣島工廠','Steel Staff Officer','鋼鐵參謀','delza','factory','#2f3548','#a8b6c9','#626570'],
['Hokkaido Snowfield','北海道雪原','Eagle Commander','荒鷹師團長','delza','mountain','#47738c','#d5edf5','#777b92'],
['Nikko Shrine','日光神社','Skull Major','骷髏少佐','delza','temple','#2d4773','#d7a9c1','#6e493e'],
['Mt. Aso','阿蘇山','Wolf Chief','狼長官','delza','mountain','#40274d','#e58967','#6e453b'],
['Tokyo Final Showdown','東京最終決戰','General Shadow','影子將軍','delza','city','#181733','#d77365','#663e57']
];
// Original-series creature identities from the Toei official character guide.
// Art is newly drawn for this fan game, not downloaded from the guides.
// Late BLACK/RX appearances are intentional crossover cameos, not canon alliances.
const monsters=[
['scorpion','Scorpion Man','Kamen Rider / Shocker',742,'medium'],
['sarracenian','Sarracenian','Kamen Rider / Shocker',743,'light'],
['hitodenger','Hitodenger','Kamen Rider / Shocker',754,'heavy'],
['tvfly','TV Fly','Kamen Rider V3 / Destron',1271,'light'],
['sawlizard','Saw Lizard','Kamen Rider V3 / Destron',1276,'medium'],
['drillmole','Drill Mole','Kamen Rider V3 / Destron',1280,'heavy'],
['neptune','Neptune','Kamen Rider X / GOD',1606,'heavy'],
['panick','Panick','Kamen Rider X / GOD',1607,'light'],
['icarus','Birdman Icarus','Kamen Rider X / GOD',1612,'light'],
['crocodile','Crocodile Beastman','Kamen Rider Amazon / Gedon',1203,'heavy'],
['crab','Crab Beastman','Kamen Rider Amazon / Gedon',1204,'medium'],
['mushroom','Mushroom Beastman','Kamen Rider Amazon / Garanda',1215,'light'],
['mechagorilla','Mecha Gorilla','Kamen Rider Stronger / Black Satan',1659,'heavy'],
['stagbeetle','Stag Beetle Kikaijin','Kamen Rider Stronger / Black Satan',1660,'medium'],
['gorgom-bat','Gorgom Bat Monster','Kamen Rider BLACK / Gorgom',1462,'light'],
['mammoth','Mammoth Monster','Kamen Rider BLACK / Gorgom',1476,'heavy'],
['gainagamos','Gaina Gamos','Kamen Rider BLACK RX / Crisis',1545,'light'],
['gungadin','Gungadin','Kamen Rider BLACK RX / Crisis',1530,'heavy']
];
export const MONSTERS=monsters.map(([id,name,series,n,tier])=>({id,name,series,tier,sprite:'monster-'+id+'.png',source:'https://www.kamen-rider-official.com/zukan/phantoms/'+n}));
// One named stronger creature carries across each two-stage block.
// All other catalog entries remain available for a future expansion.
const activeMonsters=['scorpion','sarracenian','tvfly','drillmole','neptune','crocodile','mushroom','mechagorilla','stagbeetle','gungadin'];
export const STAGES=rows.map((r,i)=>{
const soldier='soldier-'+(r[4]==='delza'?'black':r[4])+'.png';
const regularSprites=['monster-'+activeMonsters[Math.floor(i/2)]+'.png',soldier];
return {id:i+1,en:r[0],zh:r[1],boss:r[2],bossZh:r[3],group:r[4],theme:r[5],sky:r[6],horizon:r[7],brick:r[8],bossSprite:'boss'+(i+1)+'.png',regularSprites};
})
