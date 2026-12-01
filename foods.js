/* Fuelbook food data.
   All values are per 100 g and APPROXIMATE (typical Indian home-cooking averages informed by IFCT / USDA).
   They have NOT been individually verified against the IFCT tables - treat as estimates.
   Columns: name | kcal | protein g | carbs g | fat g | category | typical serving g | serving label */
const RAW=`
Oats (dry, rolled)|389|16.9|66|6.9|grain|40|½ cup dry
Oats porridge (cooked with water)|71|2.5|12|1.5|grain|250|bowl
Oats porridge (cooked with milk)|100|4.5|14|3|grain|250|bowl
Poha (cooked)|130|2.6|23|3|grain|150|plate
Upma|140|3.5|22|4.5|grain|200|plate
Idli|130|4|26|0.5|grain|50|idli
Dosa (plain)|168|3.9|29|3.7|grain|80|dosa
Masala dosa|190|4.2|27|7.5|grain|150|dosa
Uttapam|150|4.5|24|4|grain|100|uttapam
Medu vada|290|8|27|17|snack|40|vada
Sambar|50|2.5|8|1.2|dal|150|katori
Coconut chutney|180|2|6|16|other|30|2 tbsp
Besan chilla|180|8|20|7|grain|80|chilla
Moong dal chilla|160|9|20|4.5|grain|80|chilla
Dhokla|160|6|25|4|snack|60|piece
Cornflakes|357|7|84|0.4|grain|30|bowl
Muesli|360|10|66|6|grain|40|bowl
Daliya / broken wheat (cooked)|85|3|17|0.5|grain|200|bowl
White rice (cooked)|130|2.7|28|0.3|grain|150|katori
Brown rice (cooked)|123|2.7|26|1|grain|150|katori
Jeera rice|150|2.8|27|3|grain|150|katori
Veg pulao|150|3|25|4|grain|200|plate
Veg biryani|160|3.5|26|5|grain|250|plate
Chicken biryani|180|9|22|6|nonveg|250|plate
Khichdi (dal-rice)|110|4|18|2.5|grain|200|bowl
Curd rice|120|3|20|3|grain|200|bowl
Lemon rice|150|3|27|3.5|grain|200|bowl
Puffed rice (murmura)|380|6|85|0.5|snack|20|small bowl
Roti / chapati (no oil)|297|9.8|50|5|bread|40|roti
Roti / chapati with ghee|340|9|48|12|bread|45|roti
Paratha (plain)|326|7.5|45|13|bread|70|paratha
Aloo paratha|260|6|36|10|bread|100|paratha
Paneer paratha|290|9|34|13|bread|100|paratha
Thepla|320|9|45|11|bread|40|thepla
Jowar roti|270|8|56|2|bread|40|roti
Bajra roti|285|9|50|5|bread|40|roti
Naan|310|9|55|5|bread|90|naan
Puri|350|7.5|45|16|bread|25|puri
Bhatura|330|7|45|14|bread|80|bhatura
Pav (bun)|290|8|50|5|bread|40|pav
Bread, white|265|9|49|3.2|bread|28|slice
Bread, brown / whole wheat|250|10|43|3.5|bread|30|slice
Atta (wheat flour, raw)|340|12|71|1.7|raw|30|2 tbsp+
Ragi / nachni flour (raw)|328|7.3|72|1.3|raw|30|2 tbsp+
Besan (gram flour, raw)|387|22|58|6.7|raw|30|¼ cup
Rava / sooji (raw)|348|10|73|0.8|raw|30|¼ cup
Toor / arhar dal (raw)|343|22|63|1.5|raw|50|¼ cup
Moong dal (raw)|347|24|59|1.2|raw|50|¼ cup
Masoor dal (raw)|343|25|60|0.7|raw|50|¼ cup
Chana dal (raw)|360|22|60|5|raw|50|¼ cup
Rajma (raw)|333|24|60|0.8|raw|50|¼ cup
Kabuli chana (raw)|364|19|61|6|raw|50|¼ cup
Soya chunks (dry)|345|52|33|0.5|raw|30|handful
Dal tadka|110|6|14|3.5|dal|150|katori
Moong dal (cooked)|105|7|18|0.5|dal|150|katori
Toor / arhar dal (cooked)|115|6.5|19|1.5|dal|150|katori
Masoor dal (cooked)|116|9|20|0.4|dal|150|katori
Chana dal (cooked)|140|8.5|24|2|dal|150|katori
Dal makhani|150|6|13|8|dal|150|katori
Rajma curry|130|6|17|4|dal|150|katori
Chole (chana masala)|160|7|20|6|dal|150|katori
Kala chana (boiled)|164|9|27|2.7|dal|100|bowl
Moong sprouts|62|6|10|0.4|dal|100|bowl
Kadhi|80|3|8|4|dal|150|katori
Roasted chana|370|20|58|5|snack|30|handful
Aloo sabzi|110|2|16|4.5|veg|100|katori
Potato (boiled)|87|1.9|20|0.1|veg|100|medium
Sweet potato (boiled)|86|1.6|20|0.1|veg|130|medium
Mixed veg curry|90|2.5|9|5|veg|150|katori
Bhindi (okra) fry|105|2.5|8|7|veg|100|katori
Baingan bharta|85|2|8|5|veg|150|katori
Gobi (cauliflower) sabzi|90|3|8|5|veg|150|katori
Lauki (bottle gourd) sabzi|50|1.5|6|2|veg|150|katori
Palak paneer|160|8|6|12|veg|150|katori
Matar paneer|170|8|9|11|veg|150|katori
Paneer butter masala|200|8|8|15|veg|150|katori
Paneer bhurji|230|13|5|17|veg|100|katori
Paneer (raw, full-fat)|296|18|3.5|23|dairy|50|50 g block
Green peas (boiled)|81|5|14|0.4|veg|80|katori
Salad (cucumber, tomato, onion)|20|1|4|0.2|veg|100|bowl
Cucumber|15|0.7|3.6|0.1|veg|100|1 small
Tomato|18|0.9|3.9|0.2|veg|100|1 medium
Onion|40|1.1|9.3|0.1|veg|100|1 medium
Carrot|41|0.9|10|0.2|veg|60|1 carrot
Spinach / palak (raw)|23|2.9|3.6|0.4|veg|50|cup
Egg, boiled|155|13|1.1|11|nonveg|50|egg
Egg white, boiled|52|11|0.7|0.2|nonveg|33|egg white
Egg omelette (1 tsp oil)|190|11|1|15|nonveg|60|1-egg omelette
Egg curry|140|8|5|10|nonveg|150|katori
Chicken breast (cooked)|165|31|0|3.6|nonveg|100|serving
Chicken curry|150|14|4|8|nonveg|150|katori
Butter chicken|170|12|6|11|nonveg|150|katori
Tandoori chicken|150|22|3|5|nonveg|120|2 pieces
Chicken tikka|160|24|3|5.5|nonveg|100|5 pieces
Fish curry|120|13|3|6|nonveg|150|katori
Fish, fried|200|20|5|11|nonveg|100|piece
Prawn curry|110|12|4|5|nonveg|150|katori
Mutton curry|200|15|4|14|nonveg|150|katori
Milk, cow (whole)|62|3.2|4.8|3.3|dairy|200|glass
Milk, buffalo (whole)|97|3.7|5|6.5|dairy|200|glass
Milk, toned|58|3.1|4.7|3|dairy|200|glass
Milk, skimmed|34|3.4|5|0.1|dairy|200|glass
Curd / dahi (whole milk)|61|3.5|4.7|3.3|dairy|100|katori
Greek yogurt (plain)|97|9|4|5|dairy|100|katori
Raita|65|3|5|3.5|dairy|100|katori
Cheese (processed)|330|20|5|25|dairy|20|slice
Buttermilk / chaas|40|2|3|1.5|drink|200|glass
Lassi (sweet)|90|3|14|2.5|drink|250|glass
Masala chai (milk + sugar)|55|1.5|8|2|drink|150|cup
Coffee with milk & sugar|55|1.5|8|2|drink|150|cup
Black coffee / green tea|2|0.1|0.3|0|drink|200|cup
Coconut water|19|0.7|3.7|0.2|drink|250|glass
Fruit juice (packaged)|48|0.4|12|0.1|drink|200|glass
Cold drink (cola)|42|0|10.6|0|drink|250|glass
Whey protein powder|400|80|8|6|other|30|scoop
Ghee|900|0|0|100|fat|5|tsp
Butter|717|0.9|0.1|81|fat|10|2 tsp
Cooking oil|884|0|0|100|fat|5|tsp
Peanut butter|588|25|20|50|fat|16|tbsp
Sugar|387|0|100|0|other|5|tsp
Jaggery (gur)|383|0.4|98|0.1|other|10|small piece
Honey|304|0.3|82|0|other|7|tsp
Almonds|579|21|22|50|nuts|10|~8 almonds
Cashews|553|18|30|44|nuts|10|~7 cashews
Walnuts|654|15|14|65|nuts|10|~2-3 walnuts
Pistachios|560|20|28|45|nuts|10|~20 pistachios
Peanuts (roasted)|567|26|16|49|nuts|20|handful
Mixed nuts / dry fruits|607|20|21|52|nuts|20|handful
Raisins (kishmish)|299|3|79|0.5|nuts|10|~15 raisins
Chia seeds|486|17|42|31|nuts|10|tbsp
Flax seeds (alsi)|534|18|29|42|nuts|10|tbsp
Sunflower seeds|584|21|20|51|nuts|10|tbsp
Makhana (fox nuts, plain)|347|9.7|77|0.1|snack|30|bowl
Coconut (fresh)|354|3.3|15|33|nuts|30|small piece
Dates (khajoor)|282|2.5|75|0.4|fruit|20|2 dates
Dried figs (anjeer)|249|3.3|64|0.9|fruit|20|2 figs
Banana|89|1.1|23|0.3|fruit|100|1 medium (peeled)
Apple|52|0.3|14|0.2|fruit|180|apple
Mango|60|0.8|15|0.4|fruit|150|cup sliced
Papaya|43|0.5|11|0.3|fruit|150|bowl
Orange / mosambi|47|0.9|12|0.1|fruit|130|fruit
Guava (amrood)|68|2.6|14|1|fruit|100|guava
Watermelon|30|0.6|7.6|0.2|fruit|200|bowl
Grapes|69|0.7|18|0.2|fruit|100|bowl
Pomegranate|83|1.7|19|1.2|fruit|100|bowl
Pineapple|50|0.5|13|0.1|fruit|100|bowl
Chikoo (sapota)|83|0.4|20|1.1|fruit|100|fruit
Samosa|308|5|32|18|snack|80|samosa
Kachori|420|7|45|24|snack|50|kachori
Veg pakora|300|7|28|18|snack|30|piece
Aloo tikki|190|3|25|9|snack|60|tikki
Vada pav|250|6|35|10|snack|120|vada pav
Pav bhaji (bhaji only)|150|3.5|20|6|snack|250|plate
Bhel puri|160|4|28|4|snack|150|plate
Pani puri|220|4|35|7|snack|100|6 pieces
Momos (veg, steamed)|160|5|25|4|snack|25|piece
Namkeen (bhujia / sev)|560|20|40|35|snack|30|handful
Potato chips|536|7|53|34|snack|30|small pack
Biscuit (Marie)|440|7|74|12|snack|8|biscuit
Biscuit (glucose / Parle-G type)|450|7|76|13|snack|5|biscuit
Gulab jamun|300|5|48|11|sweet|40|piece
Jalebi|390|2|68|12|sweet|30|piece
Rasgulla|186|4|38|1.3|sweet|50|piece
Kheer|130|3.5|20|4|sweet|150|katori
Suji halwa|290|3|40|14|sweet|100|katori
Gajar halwa|220|4|26|11|sweet|100|katori
Besan ladoo|470|8|52|25|sweet|40|ladoo
Barfi (milk)|390|8|55|15|sweet|35|piece
Ice cream|207|3.5|24|11|sweet|70|scoop
Pesarattu (green moong dosa)|165|8|22|5|grain|90|pesarattu
Appam|150|2.5|30|2|grain|60|appam
Puttu|155|3|29|2.5|grain|100|piece
Idiyappam (string hoppers)|130|2.5|28|0.5|grain|80|2 idiyappam
Ven pongal|150|4|22|5|grain|200|bowl
Rava idli|135|4|22|3.5|grain|60|idli
Rava dosa|190|4|30|6|grain|80|dosa
Akki roti (rice roti)|200|4|36|4|bread|80|roti
Thalipeeth|230|7|32|8|bread|80|thalipeeth
Misal (usal) curry|130|6|14|5|dal|200|bowl
Sabudana khichdi|190|2.5|32|6|grain|150|plate
Handvo|180|6|22|7|snack|80|piece
Khandvi|150|5|16|7|snack|50|2 pieces
Fafda|480|12|45|28|snack|30|piece
Litti (with ghee)|290|8|40|11|bread|60|litti
Sattu (roasted gram flour, raw)|406|20|65|5.5|raw|30|2 tbsp
Makki di roti|270|6|52|4|bread|60|roti
Sarson da saag|90|4|7|5|veg|150|katori
Aloo gobi|105|3|12|5|veg|150|katori
Aloo matar|110|3.5|15|4.5|veg|150|katori
Jeera aloo|130|2|18|6|veg|100|katori
Dum aloo|140|2.5|16|8|veg|150|katori
Malai kofta|220|6|13|16|veg|150|katori
Kadai paneer|190|9|8|14|veg|150|katori
Shahi paneer|230|8|8|19|veg|150|katori
Paneer tikka|240|15|6|17|veg|100|5 pieces
Mushroom masala|85|3|7|5|veg|150|katori
Lobia (black-eyed pea) curry|120|7|17|3|dal|150|katori
Palak dal|100|6|13|3|dal|150|katori
Karela (bitter gourd) sabzi|95|2|8|6|veg|100|katori
Cabbage sabzi|70|2|8|3.5|veg|100|katori
Beans poriyal|85|3|9|4|veg|100|katori
Avial|120|2.5|9|8|veg|150|katori
Rasam|35|1.5|6|1|dal|150|katori
Tomato rice|160|3|27|4.5|grain|200|plate
Bisi bele bath|140|5|22|3.5|grain|250|plate
Tamarind rice (puliyogare)|170|3|28|5|grain|200|plate
Sambar rice|120|4.5|20|2.5|grain|250|plate
Vermicelli upma (seviyan)|150|3.5|25|4|grain|200|plate
Quinoa (cooked)|120|4.4|21|1.9|grain|150|katori
Pasta (cooked, plain)|158|5.8|31|0.9|grain|150|plate
Maggi / instant noodles (cooked)|140|3.5|20|5|snack|200|plate
Veg sandwich|200|6|28|7|snack|120|sandwich
Pizza (veg, slice)|265|11|33|10|snack|100|slice
Veg burger|250|8|34|9|snack|130|burger
French fries|312|3.4|41|15|snack|80|serving
Kulcha|300|8|50|6|bread|70|kulcha
Tandoori roti|260|8|50|2|bread|50|roti
Missi roti|290|10|45|8|bread|50|roti
Rumali roti|260|7.5|52|2|bread|40|roti
Methi paratha|290|7|40|11|bread|80|paratha
Gobi paratha|270|6.5|38|10|bread|100|paratha
Lachha paratha|370|7|45|18|bread|80|paratha
Chicken 65|260|19|9|16|nonveg|100|5 pieces
Chicken korma|180|13|6|12|nonveg|150|katori
Chicken tikka masala|165|13|7|9|nonveg|150|katori
Seekh kebab|230|16|5|16|nonveg|60|kebab
Egg bhurji|190|11|3|14|nonveg|100|serving
Keema curry (mutton)|220|16|5|15|nonveg|150|katori
Prawn fry|180|18|6|9|nonveg|100|serving
Mutton biryani|200|9|22|8|nonveg|250|plate
Fish tikka|160|22|3|6|nonveg|100|5 pieces
Dabeli|240|5|35|9|snack|100|dabeli
Sev puri|300|5|35|15|snack|100|6 pieces
Mirchi bajji|280|6|26|17|snack|50|bajji
Onion bhaji (pakoda)|320|7|30|19|snack|50|4 pieces
Mathri|480|8|55|25|snack|20|piece
Murukku / chakli|500|9|55|27|snack|20|piece
Khakhra|390|13|60|10|snack|15|khakhra
Papad (roasted)|370|20|55|2|snack|10|papad
Chikki (peanut)|480|13|58|22|sweet|25|piece
Aloo bonda|260|4|30|14|snack|60|bonda
Poha chivda (mixture)|480|10|50|26|snack|30|handful
Rasmalai|200|6|25|8|sweet|60|piece
Kaju katli|480|9|55|26|sweet|20|piece
Peda|390|9|60|13|sweet|25|piece
Soan papdi|480|6|65|22|sweet|30|piece
Mysore pak|550|7|50|35|sweet|30|piece
Payasam|150|3|22|5|sweet|150|katori
Motichoor ladoo|420|6|58|19|sweet|40|ladoo
Kulfi|190|5|22|9|sweet|70|kulfi
Sandesh|290|9|45|8|sweet|30|piece
Shrikhand|200|4|30|7|sweet|80|katori
Malpua|370|5|50|17|sweet|50|piece
Chocolate (milk)|535|7.5|59|30|sweet|20|2 squares
Nimbu pani (sweet)|30|0|8|0|drink|250|glass
Sugarcane juice|55|0.2|13.5|0|drink|250|glass
Badam milk|90|3|11|4|drink|200|glass
Haldi doodh (turmeric milk)|70|3.2|7|3.5|drink|200|glass
Thandai|130|3.5|18|5|drink|200|glass
Jaljeera|18|0.3|4|0|drink|200|glass
Aam panna|60|0.3|15|0|drink|200|glass
Bournvita / Horlicks milk|90|3.5|13|2.5|drink|200|glass
Soya milk|45|3.3|3|2|drink|200|glass
Tofu|76|8|1.9|4.8|dal|100|slab
Lychee|66|0.8|16.5|0.4|fruit|100|~6 lychees
Jackfruit|95|1.7|23|0.6|fruit|100|~4 pieces
Custard apple (sitaphal)|94|2.1|24|0.3|fruit|100|half fruit
Jamun|60|0.7|14|0.2|fruit|100|cup
Muskmelon (kharbuja)|34|0.8|8|0.2|fruit|150|bowl
Kiwi|61|1.1|15|0.5|fruit|70|kiwi
Pear (nashpati)|57|0.4|15|0.1|fruit|150|pear
Strawberries|32|0.7|7.7|0.3|fruit|100|cup
Amla (gooseberry)|44|0.9|10|0.6|fruit|50|2 amla
Plum (aloo bukhara)|46|0.7|11|0.3|fruit|60|plum
Cabbage (raw)|25|1.3|5.8|0.1|veg|70|cup
Beetroot|43|1.6|10|0.2|veg|100|1 medium
Capsicum|20|0.9|4.6|0.2|veg|100|1 medium
Mushrooms|22|3.1|3.3|0.3|veg|100|cup
Broccoli (boiled)|35|2.4|7|0.4|veg|100|cup
Pumpkin (kaddu), cooked|26|1|6.5|0.1|veg|150|katori
Drumstick (moringa) sabzi|70|2|8|3|veg|100|katori
Radish (mooli)|16|0.7|3.4|0.1|veg|50|small
`;

/* Extra search names (Hindi / regional / common spellings) so typing "chapati", "dahi", "kela" etc. finds the right food */
const ALIAS={
'Roti / chapati (no oil)':'chapati chapathi phulka fulka rotli plain roti',
'Roti / chapati with ghee':'ghee roti chapati ghee phulka ghee',
'Curd / dahi (whole milk)':'curd dahi yogurt yoghurt',
'Greek yogurt (plain)':'hung curd yogurt',
'Buttermilk / chaas':'chaas chhach mattha buttermilk',
'Masala chai (milk + sugar)':'tea chai chaay cutting chai',
'Coffee with milk & sugar':'coffee filter coffee',
'Paneer (raw, full-fat)':'cottage cheese',
'Dal tadka':'dal fry daal dal tarka',
'Moong dal (cooked)':'daal dal moong yellow dal',
'Toor / arhar dal (cooked)':'tur dal arhar dal toor daal',
'Masoor dal (cooked)':'red lentil lentils masur',
'White rice (cooked)':'rice chawal bhat steamed rice plain rice',
'Brown rice (cooked)':'brown chawal',
'Poha (cooked)':'flattened rice pohe aval',
'Idli':'idly',
'Dosa (plain)':'dosai sada dosa plain dosa',
'Chole (chana masala)':'chana masala chickpea curry chhole',
'Rajma curry':'rajma masala kidney beans',
'Aloo sabzi':'potato curry aloo ki sabzi batata bhaji',
'Potato (boiled)':'aloo boiled',
'Bhindi (okra) fry':'bhindi okra ladyfinger',
'Gobi (cauliflower) sabzi':'gobi cauliflower phool gobhi',
'Lauki (bottle gourd) sabzi':'lauki dudhi ghiya',
'Egg, boiled':'anda egg boiled eggs',
'Egg omelette (1 tsp oil)':'omlet omelet',
'Egg bhurji':'anda bhurji scrambled egg',
'Milk, cow (whole)':'milk doodh full cream milk',
'Milk, toned':'toned milk',
'Almonds':'badam',
'Cashews':'kaju',
'Walnuts':'akhrot',
'Pistachios':'pista',
'Peanuts (roasted)':'moongfali groundnut mungfali',
'Raisins (kishmish)':'kishmish raisin',
'Dates (khajoor)':'khajur date',
'Banana':'kela',
'Apple':'seb',
'Mango':'aam',
'Papaya':'papita',
'Watermelon':'tarbooz',
'Pomegranate':'anar',
'Guava (amrood)':'amrud guava',
'Ghee':'clarified butter desi ghee',
'Cooking oil':'oil tel refined oil mustard oil',
'Sugar':'cheeni shakkar',
'Jaggery (gur)':'gur jaggery',
'Puffed rice (murmura)':'murmura muri kurmura',
'Naan':'nan',
'Whey protein powder':'whey protein shake',
'Oats (dry, rolled)':'oatmeal rolled oats',
'Oats porridge (cooked with milk)':'oats milk oatmeal',
'Oats porridge (cooked with water)':'oats water porridge',
'Chicken breast (cooked)':'chicken grilled chicken boiled chicken',
'Mixed nuts / dry fruits':'nuts dry fruits dryfruits trail mix',
'Daliya / broken wheat (cooked)':'dalia porridge',
'Sambar':'sambhar',
'Coconut chutney':'chutney nariyal',
'Makhana (fox nuts, plain)':'makhana phool makhana lotus seeds',
'Flax seeds (alsi)':'flaxseed alsi',
'Chia seeds':'sabja',
'Cucumber':'kheera',
'Tomato':'tamatar',
'Onion':'pyaz',
'Carrot':'gajar',
'Spinach / palak (raw)':'palak spinach',
'Lassi (sweet)':'lassi',
'Maggi / instant noodles (cooked)':'maggi noodles',
'Sabudana khichdi':'sago sabudana',
'Pasta (cooked, plain)':'pasta macaroni spaghetti',
'Tofu':'bean curd',
'Ven pongal':'pongal khara pongal',
'Pesarattu (green moong dosa)':'moong dosa pesarattu',
'Vermicelli upma (seviyan)':'semiya seviyan vermicelli',
'Khichdi (dal-rice)':'khichri khichdi',
'Pav bhaji (bhaji only)':'bhaji pav bhaji',
'Pani puri':'golgappa gol gappa puchka',
'Medu vada':'vada',
'Kheer':'rice pudding payasam',
'Kulfi':'indian ice cream',
'Haldi doodh (turmeric milk)':'golden milk turmeric milk haldi milk',
'Sugarcane juice':'ganne ka ras',
'Nimbu pani (sweet)':'lemonade shikanji',
'Pumpkin (kaddu), cooked':'kaddu pumpkin',
'Cabbage (raw)':'patta gobi',
'Capsicum':'shimla mirch bell pepper',
'Mushrooms':'mushroom khumb',
'Beetroot':'chukandar',
'Radish (mooli)':'mooli',
'Amla (gooseberry)':'amla',
'Jamun':'black plum',
'Orange / mosambi':'orange mosambi santra sweet lime'
};

/* Nutrients per 100 g for key foods. Approximate and only for foods listed here - the app shows how much of your
   calories are covered. Columns: name | fibre g | sugar g | sodium mg | iron mg | calcium mg | vitamin B12 mcg */
const MICRO_RAW=`
Oats (dry, rolled)|10.6|1|2|4.7|54|0
Oats porridge (cooked with water)|1.7|0.2|4|0.7|9|0
Oats porridge (cooked with milk)|1.4|3|40|0.5|70|0.2
Poha (cooked)|1.5|1|250|2.5|12|0
Upma|1.5|1|300|1|15|0
Idli|1.1|0.3|180|0.7|10|0
Dosa (plain)|1.2|0.5|250|1|15|0
Masala dosa|2|1|300|1.3|20|0
Besan chilla|3|1|300|2|30|0
Moong dal chilla|3|1|250|2|25|0
Dhokla|2|3|450|1.2|30|0
Cornflakes|1.2|8|600|7.5|3|1.5
Muesli|7|15|50|3.5|50|0
Daliya / broken wheat (cooked)|2.5|0.5|5|0.8|10|0
White rice (cooked)|0.4|0.1|5|0.2|10|0
Brown rice (cooked)|1.8|0.3|5|0.5|10|0
Veg pulao|1.5|1.5|300|1|20|0
Chicken biryani|1|1|330|1.2|25|0.4
Khichdi (dal-rice)|1.5|0.5|250|1|15|0
Curd rice|0.6|2|200|0.3|60|0.2
Roti / chapati (no oil)|3.9|1|100|3|30|0
Roti / chapati with ghee|3.2|1|100|2.7|28|0
Paratha (plain)|3|1|300|2.5|30|0
Aloo paratha|3|1|320|2|30|0
Naan|2.2|3|450|2|60|0
Puri|2.7|1|250|2.3|25|0
Bread, white|2.7|5|490|3.6|140|0
Bread, brown / whole wheat|6|5|450|2.5|80|0
Dal tadka|3|1|250|2|25|0
Moong dal (cooked)|3.5|1|230|1.5|20|0
Toor / arhar dal (cooked)|3|1|230|1.5|25|0
Masoor dal (cooked)|3.5|1|230|2|20|0
Chana dal (cooked)|5|1|230|2.5|40|0
Dal makhani|3|2|330|2|50|0.2
Rajma curry|4.5|2|300|2.2|40|0
Chole (chana masala)|5|2|350|2.5|45|0
Kala chana (boiled)|7|3|20|3.5|60|0
Moong sprouts|2|4|10|1|15|0
Kadhi|0.8|3|350|0.6|60|0.2
Sambar|2|2|320|1|30|0
Roasted chana|10|5|40|5|60|0
Aloo sabzi|2|1.5|300|0.8|15|0
Potato (boiled)|1.8|0.8|5|0.4|8|0
Mixed veg curry|2.5|3|300|0.9|30|0
Bhindi (okra) fry|3.5|2|250|0.8|60|0
Baingan bharta|3|3|250|0.7|20|0
Gobi (cauliflower) sabzi|2.5|2|250|0.7|25|0
Palak paneer|2.5|2|350|2|180|0.2
Matar paneer|3|3|350|1.5|130|0.2
Paneer (raw, full-fat)|0|2|20|0.2|480|0.5
Paneer bhurji|1.2|2.5|350|1|250|0.3
Paneer butter masala|1.5|5|400|1|150|0.3
Green peas (boiled)|5.5|5|5|1.5|27|0
Salad (cucumber, tomato, onion)|1.5|3|10|0.4|20|0
Spinach / palak (raw)|2.2|0.4|79|2.7|99|0
Egg, boiled|0|1.1|124|1.2|50|1.1
Egg omelette (1 tsp oil)|0.2|1|230|1.5|55|1
Egg curry|1|2.5|350|1.2|40|0.8
Chicken breast (cooked)|0|0|74|1|15|0.3
Chicken curry|1|2|350|1.2|20|0.3
Butter chicken|1|5|400|1|40|0.3
Fish curry|0.8|1.5|350|1|40|1.5
Mutton curry|1|2|350|2|20|1.5
Milk, cow (whole)|0|4.8|43|0|120|0.45
Milk, buffalo (whole)|0|5|40|0.1|170|0.4
Milk, toned|0|4.7|45|0|120|0.45
Milk, skimmed|0|5|44|0|125|0.45
Curd / dahi (whole milk)|0|4.7|46|0.1|120|0.4
Greek yogurt (plain)|0|3.5|36|0|110|0.5
Raita|0.5|4|200|0.1|100|0.3
Cheese (processed)|0|3|1200|0.3|700|0.8
Buttermilk / chaas|0|3|180|0.1|80|0.2
Lassi (sweet)|0|13|60|0.1|100|0.3
Masala chai (milk + sugar)|0|7|20|0.1|50|0.2
Almonds|12.5|4|1|3.7|260|0
Cashews|3.3|6|12|6.7|37|0
Walnuts|6.7|2.6|2|2.9|98|0
Pistachios|10|8|1|3.9|105|0
Peanuts (roasted)|8|4|5|2|60|0
Mixed nuts / dry fruits|7|7|10|3.5|100|0
Raisins (kishmish)|3.7|59|11|1.9|50|0
Chia seeds|34|0|16|7.7|630|0
Flax seeds (alsi)|27|1.5|30|5.7|255|0
Sunflower seeds|8.6|2.6|9|5.3|78|0
Makhana (fox nuts, plain)|14|0|1|1.4|60|0
Dates (khajoor)|8|63|2|1|39|0
Dried figs (anjeer)|9.8|48|10|2|162|0
Banana|2.6|12|1|0.3|5|0
Apple|2.4|10|1|0.1|6|0
Mango|1.6|14|1|0.2|11|0
Papaya|1.7|8|8|0.3|20|0
Orange / mosambi|2.4|9|0|0.1|40|0
Guava (amrood)|5.4|9|2|0.3|18|0
Watermelon|0.4|6|1|0.2|7|0
Grapes|0.9|16|2|0.4|10|0
Pomegranate|4|14|3|0.3|10|0
Samosa|2.5|2|400|1.5|20|0
Vada pav|3|3|500|2|40|0
Pav bhaji (bhaji only)|3|4|450|1.5|40|0
Bhel puri|2.5|6|350|1.5|25|0
Gulab jamun|0.5|35|80|0.5|40|0.1
Jalebi|0.5|55|20|0.5|10|0
Kheer|0.2|14|50|0.2|100|0.3
Whey protein powder|0|4|200|0.5|300|1
Soya chunks (dry)|13|0|20|20|350|0
Ghee|0|0|0|0|0|0
Cooking oil|0|0|0|0|0|0
Butter|0|0.1|11|0|24|0.2
Sugar|0|100|0|0.1|1|0
Jaggery (gur)|0|85|30|11|80|0
Honey|0.2|82|4|0.4|6|0
`;

/* Foods that should win when several match (e.g. typing "roti" gives the plain wheat roti) */
const COMMON=['Roti / chapati (no oil)','Dal tadka','White rice (cooked)','Idli','Dosa (plain)','Curd / dahi (whole milk)','Milk, cow (whole)','Egg, boiled','Banana','Apple','Poha (cooked)','Masala chai (milk + sugar)','Paneer (raw, full-fat)','Oats (dry, rolled)','Almonds','Sambar','Chole (chana masala)','Rajma curry','Chicken curry','Aloo sabzi','Mixed veg curry','Upma','Paratha (plain)','Samosa','Bread, brown / whole wheat','Egg omelette (1 tsp oil)','Cooking oil','Ghee','Sugar','Moong dal (cooked)','Mango','Peanuts (roasted)','Walnuts','Cashews','Buttermilk / chaas','Mixed nuts / dry fruits'];

/* Ready-made plates. Each item is [food name, grams]. Tap one in "Meals" to log the whole plate. */
const THALI=[
{name:'North Indian veg thali',items:[['Roti / chapati (no oil)',80],['Dal tadka',150],['Mixed veg curry',150],['White rice (cooked)',100],['Raita',100],['Salad (cucumber, tomato, onion)',100]]},
{name:'South Indian meals',items:[['White rice (cooked)',200],['Sambar',150],['Beans poriyal',100],['Rasam',100],['Curd / dahi (whole milk)',100]]},
{name:'Dal-chawal + sabzi',items:[['White rice (cooked)',150],['Dal tadka',150],['Bhindi (okra) fry',100]]},
{name:'Rajma-chawal',items:[['White rice (cooked)',150],['Rajma curry',150],['Salad (cucumber, tomato, onion)',50]]},
{name:'Chole bhature',items:[['Chole (chana masala)',150],['Bhatura',160]]},
{name:'Idli-sambar breakfast',items:[['Idli',150],['Sambar',150],['Coconut chutney',30]]},
{name:'Masala dosa breakfast',items:[['Masala dosa',150],['Sambar',150],['Coconut chutney',30]]},
{name:'Poha + chai',items:[['Poha (cooked)',150],['Masala chai (milk + sugar)',150]]},
{name:'Aloo paratha + curd',items:[['Aloo paratha',200],['Curd / dahi (whole milk)',100]]},
{name:'Egg breakfast',items:[['Egg omelette (1 tsp oil)',120],['Bread, brown / whole wheat',60],['Masala chai (milk + sugar)',150]]},
{name:'Oats, nuts & milk bowl',items:[['Oats (dry, rolled)',40],['Milk, cow (whole)',200],['Almonds',10],['Walnuts',10],['Banana',100]]},
{name:'Chicken curry meal',items:[['White rice (cooked)',150],['Chicken curry',150],['Roti / chapati (no oil)',40],['Salad (cucumber, tomato, onion)',100]]},
{name:'Paneer meal',items:[['Roti / chapati (no oil)',80],['Palak paneer',150],['Dal tadka',100],['Salad (cucumber, tomato, onion)',100]]},
{name:'Light khichdi dinner',items:[['Khichdi (dal-rice)',250],['Curd / dahi (whole milk)',100],['Salad (cucumber, tomato, onion)',100]]}
];

const CATS={all:'All',mine:'My foods',grain:'Rice & Tiffin',bread:'Roti & Bread',dal:'Dal & Legumes',veg:'Sabzi & Veg',nonveg:'Egg & Non-veg',dairy:'Dairy',fruit:'Fruits',nuts:'Nuts & Seeds',snack:'Snacks',sweet:'Sweets',drink:'Drinks',fat:'Fats',raw:'Raw ingredients',other:'Other'};
