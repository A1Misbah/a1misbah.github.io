// Надписи на двух языках. Узбекские имена букв и переводы слов: un, ur по порядку алфавита
const UZN=["Alif", "Ba", "Ta", "Sa", "Jim", "Ha", "Xo", "Dal", "Zal", "Ro", "Zay", "Sin", "Shin", "Sod", "Zod", "To", "Zo", "Ayn", "G‘ayn", "Fa", "Qof", "Kaf", "Lam", "Mim", "Nun", "Ho", "Vav", "Ya"],
UZR=["sher", "o‘rdak", "olma", "ilon", "tuya", "kit", "non", "xo‘roz", "makkajo‘xori", "pat", "jirafa", "baliq", "quyosh", "lochin", "qurbaqa", "tovus", "soya", "uzum", "ohu", "kapalak", "oy", "kitob", "limon", "banan", "yo‘lbars", "telefon", "atirgul", "yasmin"];
const TXT={
ru:{title:"Дворец букв",play:"Играть",open:"Открой окошко",games:"Поиграем?",cred:"Чьи голоса",rst:"Начать сначала",sure:"Точно стереть цветы и буквы? Нажми ещё раз",
 paint:"Раскрась букву",pop:"Лопни шарик",pearls:"Жемчужинки",pairs:"Найди пару",beads:"Собери бусы",pics:"Угадай букву",
 tpaint:n=>"Раскрась букву "+n,tpop:n=>"Лопни шарики с буквой "+n,tpearls:n=>"Собери букву "+n,tpairs:"Найди одинаковые буквы",tbeads:"Какая буква потерялась?",tpics:"С какой буквы начинается?",
 start:"в начале",midd:"в середине",end:"в конце",color:"Раскрасить",ura:"Ура!",again:"Ещё раз",next:"Следующая буква",palace:"Во дворец",garden:"В сад",
 home:"Во дворец",sound:"Звук",listen:"послушать",rep:"Послушать ещё раз",prev:"Предыдущая буква",letter:"Буква",learned:"выучена",flower:"Новый цветок",ball:"Шарик",pearl:"Жемчужина",card:"Карточка",up:"Сверху",down:"Снизу",col:"Цвет",of:"из"},
uz:{title:"Harflar saroyi",play:"O‘ynaymiz",open:"Darchani och",games:"O‘ynaymizmi?",cred:"Ovozlar kimniki",rst:"Boshidan boshlash",sure:"Gullar va harflar o‘chirilsinmi? Yana bir marta bos",
 paint:"Harfni bo‘ya",pop:"Sharni yor",pearls:"Marvaridlar",pairs:"Juftini top",beads:"Munchoq ter",pics:"Harfni top",
 tpaint:n=>n+" harfini bo‘ya",tpop:n=>n+" harfli sharlarni yor",tpearls:n=>n+" harfini yig‘",tpairs:"Bir xil harflarni top",tbeads:"Qaysi harf yo‘qoldi?",tpics:"So‘z qaysi harfdan boshlanadi?",
 start:"boshida",midd:"o‘rtasida",end:"oxirida",color:"Bo‘yash",ura:"Ura!",again:"Yana bir bor",next:"Keyingi harf",palace:"Saroyga",garden:"Bog‘ga",
 home:"Saroyga",sound:"Ovoz",listen:"tinglash",rep:"Yana tinglash",prev:"Oldingi harf",letter:"Harf",learned:"o‘rganilgan",flower:"Yangi gul",ball:"Shar",pearl:"Marvarid",card:"Karta",up:"Tepada",down:"Pastda",col:"Rang",of:"/"}};
