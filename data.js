// IELTS General Training: 30 kunlik mashq — mazmun (sahifadagi bilan bir xil)
// created by Xojibayev Islomjon

const PLAN=[
{w:"1-hafta: imtihonni tanish va darajani aniqlash",days:[
["Listening: bitta to'liq test, vaqt bilan. Ballni yozing","20 ta yangi so'z (ish, uy-joy, transport)","listening"],
["Reading: bitta to'liq General Training test, 60 daqiqa","Speaking 1-qism: o'zingiz, ish, oila haqida 10 savolga javob","reading"],
["Writing Task 1: xat turlari. 1 ta xat yozing","20 ta yangi so'z","writing"],
["Writing Task 2: insho tuzilishi. 1 ta insho rejasini tuzing","Speaking 1-qism takrori","writing"],
["Listening: forma to'ldirish va xarita savollari","Xatolar daftarini to'ldiring","listening"],
["Sinov testi 1: to'liq Listening + Reading + Writing, vaqt bilan","Speaking: 3 ta 2-qism mavzusi","natijalar",1],
["Sinov xatolarini tahlil qiling","So'zlarni takrorlang, dam oling","natijalar"]]},
{w:"2-hafta: savol turlari va ko'nikmalar",days:[
["Reading: True / False / Not Given. 2 ta matn","20 ta yangi so'z (sog'liq, ta'lim, xarid)","reading"],
["Writing Task 1: rasmiy xat, 20 daqiqada","Speaking 2-qism: 2 ta mavzu","writing"],
["Listening: 2- va 3-qism, 2 ta qism ishlang","20 ta yangi so'z","listening"],
["Writing Task 2: fikr bildirish turi, 40 daqiqada 1 ta insho","Speaking 1-qism: 10 ta yangi savol","writing"],
["Listening: 1- va 4-qism, 2 ta qism. Reading'dan faqat 1 ta matn (20 daq)","Speaking 3-qism: 5 ta savol","listening"],
["Sinov testi 2: to'liq Listening + Reading + Writing, vaqt bilan","Speaking: to'liq 3 qism, 14 daqiqa","natijalar",1],
["Tahlil: 1-sinov bilan solishtiring","So'zlarni takrorlang, dam oling","natijalar"]]},
{w:"3-hafta: zaif tomonlarni kuchaytirish",days:[
["Eng zaif bo'limingiz: o'sha bo'limdan to'liq test","20 ta yangi so'z (ish joyi, xavfsizlik, logistika)","natijalar"],
["Writing Task 1: yarim rasmiy va norasmiy xat, 2 ta","Speaking 3-qism: \"nima uchun?\" savollari","writing"],
["Listening: 4-qism (ma'ruza), transkript bilan tekshiring","20 ta yangi so'z","listening"],
["Writing Task 2: muammo va yechim, ikki fikrni muhokama","Speaking 2-qism: 2 ta mavzu","writing"],
["Writing Task 2: 1 ta insho 40 daqiqada, so'ng Reading 3-bo'lim 20 daqiqada","Speaking 1- va 2-qism","writing"],
["Sinov testi 3: to'liq Listening + Reading + Writing, vaqt bilan","Speaking: to'liq 3 qism","natijalar",1],
["Tahlil: 3 ta sinov ballini solishtiring","So'zlarni takrorlang, dam oling","natijalar"]]},
{w:"4-hafta: imtihon sharoitida mashq",days:[
["Sinov testi 4: Listening + Reading ketma-ket, tanaffussiz","Speaking 1-qism, tezkor javoblar","natijalar",1],
["Writing: Task 1 + Task 2 birga, 60 daqiqada","Xatolar daftarini qayta o'qing","writing"],
["22-kundagi xatolar tahlili","Speaking 2-qism: 3 ta yangi mavzu","speaking"],
["Writing: 1 ta xat va 1 ta insho","30 ta eng foydali so'zni takrorlang","writing"],
["Sinov testi 5: to'liq imtihon, Speaking bilan birga","Erta uxlang","natijalar",1],
["Yengil takror: 1 ta Listening qismi va 1 ta Reading matni","Pasport va manzilni tayyorlang","listening"],
["Dam oling. Xatolar daftarini 30 daqiqa ko'rib chiqing","Erta uxlang","reja"]]},
{w:"Qo'shimcha kunlar (29\u201330)",days:[
["Imtihon kechroq bo'lsa: bitta to'liq sinov testi","Zaif bo'lim mashqi","natijalar",1],
["Writing va Speaking: bittadan topshiriq, Claude bilan tekshirish","So'zlarni takrorlang","speaking"]]}
];

const LIS=[
{id:"l1",t:"1-qism: telefon suhbati",d:"Forma to'ldirish. Har bir javob BIR SO'Z yoki RAQAM.",lines:[
["airy","Good morning, SafeBox Storage, this is Karen speaking. How can I help?"],
["rounded","Hi. I'd like to rent a storage unit for about three months."],
["airy","Of course. Can I take your name, please?"],
["rounded","Yes, it's Daniel Morton. That's M, O, R, T, O, N."],
["airy","Thank you. And a contact phone number?"],
["rounded","My mobile is oh four one two, five five six, oh nine three."],
["airy","What size unit do you need? We have small, medium and large."],
["rounded","I was thinking small, but I have a sofa and a fridge, so probably medium."],
["airy","A medium unit is eighty-five pounds a month."],
["rounded","Is there a discount if I pay for three months at once?"],
["airy","Yes, you get ten percent off."],
["airy","When would you like to start?"],
["rounded","From the fourteenth of March, please."],
["airy","And will you need a van? We rent them for thirty pounds a day."],
["rounded","No thanks, my brother has one."],
["airy","Finally, how did you hear about us?"],
["rounded","A friend recommended you, actually."],
["airy","Lovely. Please bring some photo ID, like a passport or a driving licence, when you come in."]],
qs:[
{q:"Surname: ______",a:["morton"]},
{q:"Mobile number: ______",a:["0412556093"],show:"0412 556 093"},
{q:"Unit size: ______",a:["medium"]},
{q:"Monthly cost: \u00a3______",a:["85","eightyfive"]},
{q:"Discount for paying three months: ______ %",a:["10","ten"]},
{q:"Start date: ______ March",a:["14","14th","fourteenth","the14th"]},
{q:"Heard about the company from a ______",a:["friend"]},
{q:"Must bring photo ______",a:["id","identification"]}]},
{id:"l2",t:"2-qism: skladda birinchi kun",d:"1\u20133: to'g'ri variantni tanlang. 4\u20137: BIR SO'Z yoki RAQAM.",lines:[
["glassy","Welcome to your first day at Northway Distribution Centre. My name is Paul and I'm the shift manager. I'll explain a few things before you start."],
["glassy","Your shift begins at six in the morning, but please arrive fifteen minutes early to collect your scanner and safety vest from the equipment room, which is next to the main entrance."],
["glassy","Safety boots are required at all times in the warehouse. If you don't have your own, the company will lend you a pair for the first week, but after that you must buy your own."],
["glassy","We have two breaks: a short break of fifteen minutes at nine o'clock, and lunch, which lasts forty minutes, at twelve. The staff canteen is on the first floor, above the loading bay. Hot meals are served, but many people bring their own food, and there are two microwaves you can use."],
["glassy","Now, about the work itself. Most of you will start in the picking area. Each order appears on your scanner, and the scanner shows you the shortest route. Please don't use the forklift trucks; only trained drivers are allowed to operate them. Training for forklift licences is offered every three months, and if you're interested, speak to Sarah in the HR office."],
["glassy","Finally, if you're ill and can't come to work, you must phone the shift office before five a.m. Sending a text message isn't enough."]],
qs:[
{q:"What time should new workers arrive?",o:["5.45 a.m.","6.00 a.m.","6.15 a.m."],a:["0"]},
{q:"The equipment room is next to the",o:["loading bay","main entrance","canteen"],a:["1"]},
{q:"Safety boots",o:["are always provided by the company","are lent for the first week only","are not needed in the picking area"],a:["1"]},
{q:"Lunch lasts ______ minutes.",a:["40","forty"]},
{q:"The canteen is on the ______ floor.",a:["first","1st"]},
{q:"For forklift training, speak to ______.",a:["sarah"]},
{q:"If ill, workers must ______ the shift office before 5 a.m.",a:["phone","call","telephone"]}]},
{id:"l3",t:"3-qism: ikki talaba suhbati",d:"To'g'ri variantni tanlang yoki BIR SO'Z yoki RAQAM yozing.",lines:[
["rounded","So, Anna, have you chosen a topic for our business project?"],
["airy","I was thinking about home deliveries. Online shopping has grown so fast that delivery companies are struggling."],
["rounded","Good idea. But it's a big topic. Should we focus on one problem?"],
["airy","Yes. I think the biggest problem is failed deliveries, when nobody is at home."],
["rounded","Right. I read that about one in ten parcels isn't delivered the first time."],
["airy","That's a lot. And each second attempt costs the company money and creates more traffic."],
["rounded","What solutions should we look at? Parcel lockers?"],
["airy","Lockers, definitely. And also delivery to a neighbour. I'm less sure about drones. They're still too expensive in most cities."],
["rounded","Agreed, let's leave drones out. How should we collect data?"],
["airy","A short online survey would be quickest. Interviews take too long."],
["rounded","But a survey alone won't tell us what the companies think. Could we interview one manager?"],
["airy","My uncle manages a depot. I'm sure he'd talk to us."],
["rounded","Perfect. When's the deadline again?"],
["airy","The twentieth of May. Let's finish the survey by the end of April."]],
qs:[
{q:"The main problem they will focus on is",o:["slow delivery","failed deliveries","damaged parcels"],a:["1"]},
{q:"About one in ______ parcels is not delivered the first time.",a:["10","ten"]},
{q:"Which solution will they NOT include?",o:["parcel lockers","delivery to a neighbour","drones"],a:["2"]},
{q:"Why do they reject this solution?",o:["it is too expensive","it is too dangerous","it is too slow"],a:["0"]},
{q:"Main way to collect data: an online ______",a:["survey"]},
{q:"They will interview Anna's ______.",a:["uncle"]},
{q:"Project deadline: ______ May",a:["20","20th","twentieth"]}]}
];

const RD=[
{id:"r1",t:"1-bo'lim: sport markazi e'loni",d:"TRUE, FALSE yoki NOT GIVEN ni tanlang. Tavsiya: 15 daqiqa.",m:15,text:`Riverside Community Sports Centre \u2013 Winter Opening Information

The centre is open from 6.30 am to 10 pm Monday to Friday, and from 8 am to 6 pm at weekends. On public holidays, only the swimming pool is open, from 9 am to 1 pm.

Membership: Adult membership costs \u00a328 per month. Students and people over 65 pay \u00a318. Children under 12 can swim free of charge when accompanied by a paying adult.

Classes: Yoga and circuit training classes run every weekday evening. Places in classes must be booked online at least 24 hours in advance. Members who miss a class three times without cancelling will not be able to book classes for one month.

Swimming pool: The pool will be closed for repairs from 1 to 14 February. During this time, members may use the pool at Hillside Leisure Centre at no extra cost.

Lockers: Lockers require a \u00a31 coin, which is returned when you open the locker. The centre is not responsible for valuables left in lockers.

Parking: Free parking is available for up to three hours. Cars parked for longer may be fined.`,
tfng:1,qs:[
{q:"The centre opens earlier on weekdays than at weekends.",a:["0"]},
{q:"On public holidays, the gym is open in the morning.",a:["1"]},
{q:"Students pay less than other adults.",a:["0"]},
{q:"Children under 12 can swim alone for free.",a:["1"]},
{q:"Yoga is the most popular class at the centre.",a:["2"]},
{q:"Members can use another pool at no extra cost during the repairs.",a:["0"]},
{q:"The centre has a caf\u00e9.",a:["2"]},
{q:"Drivers can park for up to three hours without paying.",a:["0"]}]},
{id:"r2",t:"2-bo'lim: sklad xavfsizlik qoidalari",d:"Gaplarni to'ldiring. Matndan IKKI SO'ZDAN KO'P BO'LMAGAN javob yoki RAQAM. Tavsiya: 20 daqiqa.",m:20,text:`Health and safety for new warehouse staff

Manual handling
Before lifting any item, check its weight, which is printed on the label. Items over 25 kg must never be lifted by one person; ask a colleague for help or use a pallet truck. Bend your knees, not your back, and keep the load close to your body.

Reporting accidents
All accidents, however small, must be written in the accident book, which is kept in the first-aid room. If a colleague is injured, call one of the trained first-aiders, whose names are displayed on the noticeboard in the canteen.

Fire safety
When the fire alarm sounds, stop work immediately and leave by the nearest exit. Do not stop to collect personal belongings. The assembly point is in the car park opposite the main gate. A fire drill takes place every six months, without warning.

Personal protective equipment
High-visibility vests must be worn at all times on the warehouse floor. Gloves are provided for handling sharp or rough materials and should be replaced as soon as they are damaged. Ear protection is only required in the packing area, where the machines are very noisy.`,
qs:[
{q:"The weight of an item is shown on the ______.",a:["label","thelabel"]},
{q:"Items heavier than ______ kg need two people or equipment.",a:["25"]},
{q:"All accidents must be recorded in the ______.",a:["accidentbook","theaccidentbook"],show:"accident book"},
{q:"The names of first-aiders are on the noticeboard in the ______.",a:["canteen","thecanteen"]},
{q:"After leaving the building, staff go to the ______ opposite the main gate.",a:["carpark","thecarpark"],show:"car park"},
{q:"Fire drills happen every ______ months.",a:["6","six"]},
{q:"Damaged ______ should be replaced immediately.",a:["gloves"]},
{q:"Ear protection is needed only in the ______.",a:["packingarea","thepackingarea"],show:"packing area"}]},
{id:"r3",t:"3-bo'lim: konteyner tarixi (uzun matn)",d:"To'g'ri variantni tanlang. Tavsiya: 20 daqiqa.",m:20,text:`How a Simple Box Changed World Trade

Before the 1950s, loading a ship was slow and expensive. Goods arrived at ports in sacks, barrels and wooden crates of every size, and teams of dock workers carried them on board one by one. A large cargo ship could spend a week or more in port, and a significant share of goods was damaged or stolen on the way.

The idea that changed this came from Malcom McLean, an American trucking businessman. Frustrated by the hours his drivers spent waiting at ports, he realised that it would be far more efficient to lift the whole body of a truck onto a ship, rather than unloading its contents. In 1956, a converted tanker carried fifty-eight metal boxes from New Jersey to Texas. It was the start of container shipping.

The real breakthrough, however, was standardisation. In the 1960s, international agreements fixed the sizes of containers, so that the same box could travel on any ship, train or truck in the world. Ports invested in huge cranes designed to lift these boxes, and new ships were built to carry thousands of them.

The effects were dramatic. Loading times fell from days to hours, and the cost of moving goods across oceans dropped so much that it became cheaper to make products in one country and sell them in another. Many economists believe that containers did more to increase world trade than most trade agreements.

There were losers too. Thousands of dock workers lost their jobs, and old city-centre ports, which had no space for cranes and container storage, were closed. New ports were built far from city centres, often in places with deep water and good road and rail connections.

Today, most goods traded between countries travel by sea, and most manufactured goods travel in containers. Modern warehouses and distribution centres are designed around the container, and its arrival is still the starting point of the journey that brings products to shop shelves.`,
qs:[
{q:"Before the 1950s, a main problem with loading ships was that",o:["ships were too small","goods came in many different kinds of packages","there were too few dock workers"],a:["1"]},
{q:"McLean got his idea because",o:["his trucks waited too long at ports","he had worked on a ship","he wanted to export goods to Texas"],a:["0"]},
{q:"The first container voyage in 1956 used",o:["a new container ship","a converted tanker","a train"],a:["1"]},
{q:"According to the writer, the most important step was",o:["building bigger cranes","agreeing standard container sizes","building new ports"],a:["1"]},
{q:"One result of cheaper shipping was that",o:["goods could be made in one country and sold in another","dock workers earned more","trade agreements were cancelled"],a:["0"]},
{q:"Old city-centre ports closed mainly because",o:["they had no space for cranes and storage","the water was too shallow","the workers went on strike"],a:["0"]},
{q:"What is the writer's main purpose?",o:["to criticise world trade","to explain how containers changed trade","to describe a modern warehouse"],a:["1"]}]}
];

const WR=[
{id:"w11",k:1,m:20,min:150,lv:"Rasmiy xat",p:`You recently bought a washing machine online, but it was delivered damaged.

Write a letter to the company. In your letter:
\u2022 describe the problem
\u2022 explain how this has affected you
\u2022 say what you would like the company to do

Begin your letter: Dear Sir or Madam,`},
{id:"w12",k:1,m:20,min:150,lv:"Yarim rasmiy xat",p:`Your manager has asked staff to suggest ways to improve the workplace.

Write a letter to your manager. In your letter:
\u2022 describe one problem in your workplace
\u2022 suggest a solution
\u2022 explain how this would help the company

Begin your letter: Dear Mr Wilson,`},
{id:"w13",k:1,m:20,min:150,lv:"Norasmiy xat",p:`A friend from another country is planning to visit your city next month.

Write a letter to your friend. In your letter:
\u2022 suggest the best time to visit
\u2022 recommend some places to see
\u2022 offer help with accommodation

Begin your letter: Dear ...,`},
{id:"w14",k:1,m:20,min:150,lv:"Rasmiy xat",p:`You want to take one week of unpaid leave to attend a family event.

Write a letter to your employer. In your letter:
\u2022 explain why you need the leave
\u2022 say when you would like to take it
\u2022 describe how your work will be covered

Begin your letter: Dear Sir or Madam,`},
{id:"w21",k:2,m:40,min:250,lv:"Ikki fikrni muhokama",p:`Some people believe that it is better to work for a large company, while others prefer to work for a small company.

Discuss both views and give your own opinion.

Give reasons for your answer and include any relevant examples from your own knowledge or experience.`},
{id:"w22",k:2,m:40,min:250,lv:"Sabab va fikr",p:`In many countries, more and more people are moving abroad to work.

What are the reasons for this? Is this a positive or negative development?

Give reasons for your answer and include any relevant examples from your own knowledge or experience.`},
{id:"w23",k:2,m:40,min:250,lv:"Afzallik va kamchilik",p:`Online shopping is replacing traditional shops.

Do the advantages of this outweigh the disadvantages?

Give reasons for your answer and include any relevant examples from your own knowledge or experience.`},
{id:"w24",k:2,m:40,min:250,lv:"Muammo va yechim",p:`Many young people today do not know basic life skills such as cooking or managing money.

Why is this happening? What can be done to solve this problem?

Give reasons for your answer and include any relevant examples from your own knowledge or experience.`},
{id:"w25",k:2,m:40,min:250,lv:"Rozi yoki rozi emas",p:`Some people think that employers should pay for their workers to learn new skills.

To what extent do you agree or disagree?

Give reasons for your answer and include any relevant examples from your own knowledge or experience.`}
];

const SP=[
{id:"s1a",k:1,lv:"1-qism: ish",p:"Do you work or are you a student?\nWhat do you like most about your job?\nIs your job difficult? Why or why not?\nWould you like to change your job in the future?",prep:0,m:4},
{id:"s1b",k:1,lv:"1-qism: shahar va bo'sh vaqt",p:"Where is your hometown?\nWhat do you like about living there?\nWhat do you usually do in your free time?\nDo you prefer spending time alone or with friends?",prep:0,m:4},
{id:"s1c",k:1,lv:"1-qism: ovqat va transport",p:"What kind of food do you like?\nDo you often cook at home?\nHow do you usually travel to work?\nIs public transport good in your city?",prep:0,m:4},
{id:"s2a",k:2,lv:"2-qism: ishda o'rgangan ko'nikma",p:"Describe a skill you learned at work.\n\nYou should say:\n\u2022 what the skill is\n\u2022 how you learned it\n\u2022 how difficult it was\nand explain why this skill is useful.",prep:1,m:2},
{id:"s2b",k:2,lv:"2-qism: yordam bergan inson",p:"Describe a person who helped you in an important way.\n\nYou should say:\n\u2022 who this person is\n\u2022 how you know them\n\u2022 what they did to help you\nand explain how you felt about it.",prep:1,m:2},
{id:"s2c",k:2,lv:"2-qism: kelajakdagi maqsad",p:"Describe a goal you want to achieve in the future.\n\nYou should say:\n\u2022 what the goal is\n\u2022 when you decided on it\n\u2022 what you are doing to achieve it\nand explain why it is important to you.",prep:1,m:2},
{id:"s2d",k:2,lv:"2-qism: esda qolgan safar",p:"Describe a journey you remember well.\n\nYou should say:\n\u2022 where you went\n\u2022 who you went with\n\u2022 what happened on the journey\nand explain why you remember it.",prep:1,m:2},
{id:"s3a",k:3,lv:"3-qism: ish va ko'nikmalar",p:"Which skills are most important for young people starting work today?\nShould companies or workers pay for training? Why?\nHow will technology change jobs in warehouses and factories in the future?",prep:0,m:5},
{id:"s3b",k:3,lv:"3-qism: chet elda ishlash",p:"Why do many people choose to work in another country?\nWhat difficulties do people face when they move abroad?\nIs it better for a country when its workers go abroad or stay at home?",prep:0,m:5}
];

module.exports={PLAN,LIS,RD,WR,SP};
