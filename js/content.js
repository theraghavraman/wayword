// Course content. One row per item, columns: English | Spanish | French | German | Hindi.
// The other languages live in lang/<code>.js, one file each, with rows in the same order as here.
// "~" separates accepted alternatives; the first one is what learners see.
// {L} is replaced with the name of the language being learned.
// Every target-language token must appear in GLOSS or in the word list (test/content.test.js checks).

import fa from './lang/fa.js';
import ar from './lang/ar.js';
import ur from './lang/ur.js';
import he from './lang/he.js';
import zh from './lang/zh.js';
import ru from './lang/ru.js';
import el from './lang/el.js';
import la from './lang/la.js';
import en from './lang/en.js';

// col: column in the tables below. pack: the language's own file. roman: has a pronunciation line in Roman letters.
// rtl: written right to left. articles: nouns are taught with "the". joined: written without spaces between words.
// anyOrder: word order is free. quiet: phones cannot recognise it, so no speaking exercises. mono: taught in the language itself.
export const LANGS = {
  es: { name: 'Spanish', own: 'Español', tts: 'es-ES', col: 1, articles: true, hello: '¡Hola!', color: 'rasp' },
  fr: { name: 'French', own: 'Français', tts: 'fr-FR', col: 2, articles: true, hello: 'Bonjour !', color: 'cobalt' },
  de: { name: 'German', own: 'Deutsch', tts: 'de-DE', col: 3, articles: true, hello: 'Hallo!', color: 'orange' },
  hi: { name: 'Hindi', own: 'हिन्दी', tts: 'hi-IN', col: 4, roman: true, letters: 'Devanagari', hello: 'नमस्ते!', color: 'teal' },
  ur: { name: 'Urdu', own: 'اردو', tts: 'ur-PK', pack: ur, roman: true, rtl: true, letters: 'Urdu', hello: 'سلام!', color: 'olive' },
  fa: { name: 'Farsi', own: 'فارسی', tts: 'fa-IR', pack: fa, roman: true, rtl: true, letters: 'Persian', hello: 'سلام!', color: 'plum' },
  ar: { name: 'Arabic', own: 'العربية', tts: 'ar-SA', pack: ar, roman: true, rtl: true, letters: 'Arabic', hello: 'مرحباً!', color: 'teal' },
  he: { name: 'Hebrew', own: 'עברית', tts: 'he-IL', pack: he, roman: true, rtl: true, letters: 'Hebrew', hello: 'שלום!', color: 'cobalt' },
  zh: { name: 'Mandarin', own: '中文', tts: 'zh-CN', pack: zh, roman: true, joined: true, letters: 'Chinese', hello: '你好！', color: 'rasp' },
  ru: { name: 'Russian', own: 'Русский', tts: 'ru-RU', pack: ru, roman: true, letters: 'Cyrillic', hello: 'Привет!', color: 'orange' },
  el: { name: 'Greek', own: 'Ελληνικά', tts: 'el-GR', pack: el, roman: true, articles: true, letters: 'Greek', hello: 'Γεια σου!', color: 'cobalt' },
  la: { name: 'Latin', own: 'Latina', tts: 'la', pack: la, anyOrder: true, quiet: true, hello: 'Salve!', color: 'plum' },
  en: { name: 'English', own: 'English', tts: 'en-US', pack: en, mono: true, hello: 'Hello!', color: 'olive' },
};

// Each lesson teaches three words and three sentences, in order. "@icon" marks words with a drawing.
export const UNITS = [
  {
    title: 'First hellos', scene: 'station', color: 'rasp',
    lessons: ['On the platform', 'How are you?', 'Names and friends', 'Where from?'],
    words: `
hello | hola | bonjour | hallo | नमस्ते
yes | sí | oui | ja | हाँ
thank you~thanks | gracias | merci | danke | धन्यवाद~शुक्रिया
no | no | non | nein | नहीं
please | por favor | s'il vous plaît~s'il te plaît | bitte | कृपया
fine~well~good~okay | bien | bien | gut | ठीक
the name | el nombre | le nom | der Name | नाम
the friend @friend | el amigo | l'ami | der Freund | दोस्त
the city~the town @city | la ciudad | la ville | die Stadt | शहर
the language | el idioma~la lengua | la langue | die Sprache | भाषा
goodbye~bye | adiós | au revoir | auf Wiedersehen~tschüss | अलविदा
good night | buenas noches | bonne nuit | gute Nacht | शुभ रात्रि`,
    sentences: `
Hello, I am Maya. | Hola, soy Maya.~Hola, yo soy Maya. | Bonjour, je suis Maya. | Hallo, ich bin Maya. | नमस्ते, मैं माया हूँ।
Yes, thank you.~Yes, thanks. | Sí, gracias. | Oui, merci. | Ja, danke. | हाँ, धन्यवाद।~हाँ, शुक्रिया।
Yes, I am Leo. | Sí, soy Leo.~Sí, yo soy Leo. | Oui, je suis Leo. | Ja, ich bin Leo. | हाँ, मैं लियो हूँ।
No, thank you.~No, thanks. | No, gracias. | Non, merci. | Nein, danke. | नहीं, धन्यवाद।~नहीं, शुक्रिया।
How are you? | ¿Cómo estás?~¿Cómo está?~¿Cómo está usted? | Comment vas-tu ?~Comment ça va ?~Ça va ?~Comment allez-vous ? | Wie geht es dir?~Wie geht's?~Wie geht es Ihnen? | आप कैसे हैं?~आप कैसी हैं?~तुम कैसे हो?~तुम कैसी हो?
I am fine, thank you.~I am well, thank you.~I am fine, thanks.~I am well, thanks. | Estoy bien, gracias.~Yo estoy bien, gracias. | Je vais bien, merci.~Ça va bien, merci. | Mir geht es gut, danke.~Es geht mir gut, danke. | मैं ठीक हूँ, धन्यवाद।~मैं ठीक हूँ, शुक्रिया।
My name is Leo.~I am called Leo. | Me llamo Leo.~Mi nombre es Leo.~Yo me llamo Leo. | Je m'appelle Leo.~Mon nom est Leo. | Ich heiße Leo.~Mein Name ist Leo. | मेरा नाम लियो है।
Leo is my friend. | Leo es mi amigo. | Leo est mon ami. | Leo ist mein Freund. | लियो मेरा दोस्त है।
It is a big city.~This is a big city.~It is a large city. | Es una ciudad grande.~Es una gran ciudad. | C'est une grande ville. | Das ist eine große Stadt.~Es ist eine große Stadt. | यह एक बड़ा शहर है।~यह बड़ा शहर है।
Where are you from? | ¿De dónde eres?~¿De dónde es usted? | Tu viens d'où ?~D'où viens-tu ?~D'où venez-vous ?~Vous venez d'où ?~Tu es d'où ? | Woher kommst du?~Woher kommen Sie? | आप कहाँ से हैं?~तुम कहाँ से हो?
I speak a little {L}. | Hablo un poco de español.~Yo hablo un poco de español. | Je parle un peu français.~Je parle un peu le français. | Ich spreche ein bisschen Deutsch.~Ich spreche ein wenig Deutsch. | मैं थोड़ी हिन्दी बोलता हूँ।~मैं थोड़ी हिन्दी बोलती हूँ।
Goodbye, my friend. | Adiós, mi amigo.~Adiós, amigo mío.~Adiós, mi amiga. | Au revoir, mon ami.~Au revoir, mon amie. | Auf Wiedersehen, mein Freund.~Tschüss, mein Freund. | अलविदा, मेरे दोस्त।`,
  },
  {
    title: 'At the café', scene: 'cafe', color: 'teal',
    lessons: ['Something to drink', 'Bread and apples', 'A free table', 'Hot or cold?'],
    words: `
the coffee @coffee | el café | le café | der Kaffee | कॉफ़ी
the tea @tea | el té | le thé | der Tee | चाय
the water @water | el agua | l'eau | das Wasser | पानी
the bread @bread | el pan | le pain | das Brot | रोटी
the milk @milk | la leche | le lait | die Milch | दूध
the apple @apple | la manzana | la pomme | der Apfel | सेब
the table @table | la mesa | la table | der Tisch | मेज़
the menu | la carta~el menú | la carte~le menu | die Speisekarte | मेन्यू
the bill~the check | la cuenta | l'addition | die Rechnung | बिल
the sugar @sugar | el azúcar | le sucre | der Zucker | चीनी
hot | caliente | chaud | heiß | गरम
cold | frío | froid | kalt | ठंडा`,
    sentences: `
I would like a coffee.~I want a coffee. | Quisiera un café.~Quiero un café.~Me gustaría un café. | Je voudrais un café.~J'aimerais un café. | Ich möchte einen Kaffee.~Ich hätte gern einen Kaffee. | मुझे एक कॉफ़ी चाहिए।
Two teas, please.~Two cups of tea, please. | Dos tés, por favor. | Deux thés, s'il vous plaît.~Deux thés, s'il te plaît. | Zwei Tee, bitte.~Zwei Tees, bitte. | दो चाय, कृपया।~कृपया दो चाय दीजिए।~दो चाय दीजिए।
I drink water.~I am drinking water. | Bebo agua.~Yo bebo agua.~Tomo agua. | Je bois de l'eau. | Ich trinke Wasser. | मैं पानी पीता हूँ।~मैं पानी पीती हूँ।
I eat bread.~I am eating bread. | Como pan.~Yo como pan. | Je mange du pain. | Ich esse Brot. | मैं रोटी खाता हूँ।~मैं रोटी खाती हूँ।
The apple is red. | La manzana es roja.~La manzana está roja. | La pomme est rouge. | Der Apfel ist rot. | सेब लाल है।
I drink coffee with milk.~I am drinking coffee with milk. | Bebo café con leche.~Yo bebo café con leche.~Tomo café con leche. | Je bois du café avec du lait.~Je bois du café au lait. | Ich trinke Kaffee mit Milch. | मैं दूध वाली कॉफ़ी पीता हूँ।~मैं दूध वाली कॉफ़ी पीती हूँ।
Is this table free? | ¿Está libre esta mesa?~¿Esta mesa está libre? | Cette table est libre ?~Est-ce que cette table est libre ?~Cette table est-elle libre ? | Ist dieser Tisch frei?~Ist der Tisch frei? | क्या यह मेज़ खाली है?
Here is the menu. | Aquí está la carta.~Aquí está el menú.~Aquí tienes la carta. | Voici la carte.~Voici le menu.~Voilà la carte. | Hier ist die Speisekarte. | यह रहा मेन्यू।~मेन्यू यहाँ है।
The bill, please.~The check, please. | La cuenta, por favor. | L'addition, s'il vous plaît.~L'addition, s'il te plaît. | Die Rechnung, bitte. | बिल, कृपया।~कृपया बिल दीजिए।~बिल दीजिए।
The tea is hot. | El té está caliente. | Le thé est chaud. | Der Tee ist heiß. | चाय गरम है।~चाय गर्म है।
The water is cold. | El agua está fría. | L'eau est froide. | Das Wasser ist kalt. | पानी ठंडा है।
Without sugar, please.~No sugar, please. | Sin azúcar, por favor. | Sans sucre, s'il vous plaît.~Sans sucre, s'il te plaît. | Ohne Zucker, bitte. | बिना चीनी के, कृपया।~चीनी के बिना, कृपया।~बिना चीनी, कृपया।`,
  },
  {
    title: 'Getting around', scene: 'town', color: 'cobalt',
    lessons: ['Catch the train', 'Left and right', 'Checking in', 'Near or far?'],
    words: `
the train @train | el tren | le train | der Zug | ट्रेन~रेलगाड़ी
the station @station | la estación | la gare | der Bahnhof | स्टेशन
the ticket @ticket | el billete~el boleto | le billet | die Fahrkarte~das Ticket | टिकट
the street~the road @street | la calle | la rue | die Straße | सड़क
left~to the left~on the left | a la izquierda~izquierda | à gauche~gauche | links | बाएँ
right~to the right~on the right | a la derecha~derecha | à droite~droite | rechts | दाएँ
the hotel @hotel | el hotel | l'hôtel | das Hotel | होटल
the key @key | la llave | la clé~la clef | der Schlüssel | चाबी
the suitcase @suitcase | la maleta | la valise | der Koffer | सूटकेस
the map @map | el mapa | le plan | der Stadtplan~die Karte | नक्शा
near~nearby | cerca | près | in der Nähe~nah | पास
far | lejos | loin | weit | दूर`,
    sentences: `
Where is the station? | ¿Dónde está la estación? | Où est la gare ?~Où se trouve la gare ? | Wo ist der Bahnhof? | स्टेशन कहाँ है?
The train is late. | El tren llega tarde.~El tren está retrasado.~El tren va con retraso. | Le train est en retard. | Der Zug hat Verspätung.~Der Zug ist verspätet.~Der Zug ist zu spät. | ट्रेन लेट है।
I need a ticket. | Necesito un billete.~Necesito un boleto.~Yo necesito un billete. | J'ai besoin d'un billet.~Il me faut un billet. | Ich brauche eine Fahrkarte.~Ich brauche ein Ticket. | मुझे एक टिकट चाहिए।
Turn left here.~Turn left. | Gira a la izquierda aquí.~Gira aquí a la izquierda.~Gire a la izquierda aquí. | Tournez à gauche ici.~Tourne à gauche ici.~Tournez ici à gauche. | Hier links abbiegen.~Biegen Sie hier links ab.~Bieg hier links ab. | यहाँ बाएँ मुड़िए।~यहाँ से बाएँ मुड़िए।
The café is on the right. | El café está a la derecha.~La cafetería está a la derecha. | Le café est à droite.~Le café est sur la droite. | Das Café ist rechts.~Das Café ist auf der rechten Seite. | कैफ़े दाईं तरफ़ है।~कैफ़े दाईं ओर है।
This street is long.~This road is long. | Esta calle es larga. | Cette rue est longue. | Diese Straße ist lang. | यह सड़क लंबी है।
I have a suitcase. | Tengo una maleta.~Yo tengo una maleta. | J'ai une valise. | Ich habe einen Koffer. | मेरे पास एक सूटकेस है।
Where is my key? | ¿Dónde está mi llave? | Où est ma clé ?~Où est ma clef ? | Wo ist mein Schlüssel? | मेरी चाबी कहाँ है?
The hotel is small. | El hotel es pequeño. | L'hôtel est petit. | Das Hotel ist klein. | होटल छोटा है।
The hotel is near the station.~The hotel is close to the station. | El hotel está cerca de la estación. | L'hôtel est près de la gare.~L'hôtel est proche de la gare. | Das Hotel ist in der Nähe vom Bahnhof.~Das Hotel ist in der Nähe des Bahnhofs.~Das Hotel ist nah am Bahnhof. | होटल स्टेशन के पास है।
Is it far?~Is that far? | ¿Está lejos?~¿Es lejos?~¿Queda lejos? | C'est loin ?~Est-ce que c'est loin ?~Est-ce loin ? | Ist es weit?~Ist das weit? | क्या यह दूर है?~क्या वह दूर है?
Do you have a map? | ¿Tienes un mapa?~¿Tiene un mapa?~¿Tiene usted un mapa? | Vous avez un plan ?~Tu as un plan ?~Avez-vous un plan ?~As-tu un plan ?~Est-ce que vous avez un plan ? | Haben Sie einen Stadtplan?~Hast du einen Stadtplan?~Haben Sie eine Karte?~Hast du eine Karte? | क्या आपके पास नक्शा है?~क्या आपके पास एक नक्शा है?`,
  },
  {
    title: 'People and home', scene: 'home', color: 'orange',
    lessons: ['Meet my parents', 'The whole family', 'Around the house', 'Pets and books'],
    words: `
the mother~the mom | la madre | la mère | die Mutter | माँ
the father~the dad | el padre | le père | der Vater | पिता
the sister | la hermana | la sœur | die Schwester | बहन
the brother | el hermano | le frère | der Bruder | भाई
the child~the kid~the boy | el niño | l'enfant | das Kind | बच्चा
the family @family | la familia | la famille | die Familie | परिवार
the house~the home @house | la casa | la maison | das Haus | घर
the door @door | la puerta | la porte | die Tür | दरवाज़ा
the kitchen | la cocina | la cuisine | die Küche | रसोई
the dog @dog | el perro | le chien | der Hund | कुत्ता
the cat @cat | el gato | le chat | die Katze | बिल्ली
the book @book | el libro | le livre | das Buch | किताब`,
    sentences: `
This is my mother. | Esta es mi madre. | C'est ma mère.~Voici ma mère. | Das ist meine Mutter. | ये मेरी माँ हैं।~यह मेरी माँ है।~यह मेरी माँ हैं।
My father cooks well. | Mi padre cocina bien. | Mon père cuisine bien. | Mein Vater kocht gut. | मेरे पिता अच्छा खाना बनाते हैं।
I have a sister.~I have one sister. | Tengo una hermana.~Yo tengo una hermana. | J'ai une sœur. | Ich habe eine Schwester. | मेरी एक बहन है।
My brother lives here. | Mi hermano vive aquí. | Mon frère habite ici.~Mon frère vit ici. | Mein Bruder wohnt hier.~Mein Bruder lebt hier. | मेरा भाई यहाँ रहता है।
The child is sleeping.~The child sleeps.~The boy is sleeping. | El niño está durmiendo.~El niño duerme. | L'enfant dort. | Das Kind schläft. | बच्चा सो रहा है।
My family is small. | Mi familia es pequeña. | Ma famille est petite. | Meine Familie ist klein. | मेरा परिवार छोटा है।
The house has two doors.~There are two doors in the house. | La casa tiene dos puertas. | La maison a deux portes. | Das Haus hat zwei Türen. | घर में दो दरवाज़े हैं।
We eat in the kitchen.~We are eating in the kitchen. | Comemos en la cocina.~Nosotros comemos en la cocina. | Nous mangeons dans la cuisine.~On mange dans la cuisine. | Wir essen in der Küche. | हम रसोई में खाते हैं।~हम रसोई में खाना खाते हैं।
Open the door, please.~Please open the door. | Abre la puerta, por favor.~Abra la puerta, por favor. | Ouvrez la porte, s'il vous plaît.~Ouvre la porte, s'il te plaît. | Öffne die Tür, bitte.~Öffne bitte die Tür.~Öffnen Sie bitte die Tür.~Mach bitte die Tür auf. | कृपया दरवाज़ा खोलिए।~दरवाज़ा खोलिए, कृपया।
The dog is under the table. | El perro está debajo de la mesa.~El perro está bajo la mesa. | Le chien est sous la table. | Der Hund ist unter dem Tisch.~Der Hund liegt unter dem Tisch. | कुत्ता मेज़ के नीचे है।
The cat drinks milk.~The cat is drinking milk. | El gato bebe leche.~El gato toma leche. | Le chat boit du lait. | Die Katze trinkt Milch. | बिल्ली दूध पीती है।
I am reading a book.~I read a book. | Estoy leyendo un libro.~Leo un libro. | Je lis un livre. | Ich lese ein Buch. | मैं एक किताब पढ़ रहा हूँ।~मैं एक किताब पढ़ रही हूँ।`,
  },
  {
    title: 'At the market', scene: 'market', color: 'plum',
    lessons: ['One, two, three', 'How much?', 'Trying things on', 'Flowers and eggs'],
    words: `
one | uno~un~una | un~une | eins | एक
two | dos | deux | zwei | दो
three | tres | trois | drei | तीन
the market @market | el mercado | le marché | der Markt | बाज़ार
the money @money | el dinero | l'argent | das Geld | पैसे
expensive | caro | cher | teuer | महँगा
the shirt @shirt | la camisa | la chemise | das Hemd | कमीज़
the shoes @shoes | los zapatos | les chaussures | die Schuhe | जूते
red | rojo | rouge | rot | लाल
blue | azul | bleu | blau | नीला
the flower @flower | la flor | la fleur | die Blume | फूल
the egg @egg | el huevo | l'œuf | das Ei | अंडा`,
    sentences: `
Three apples, please. | Tres manzanas, por favor. | Trois pommes, s'il vous plaît.~Trois pommes, s'il te plaît. | Drei Äpfel, bitte. | तीन सेब, कृपया।~कृपया तीन सेब दीजिए।~तीन सेब दीजिए।
I have two brothers. | Tengo dos hermanos.~Yo tengo dos hermanos. | J'ai deux frères. | Ich habe zwei Brüder. | मेरे दो भाई हैं।
One ticket or two? | ¿Un billete o dos?~¿Un boleto o dos? | Un billet ou deux ? | Eine Fahrkarte oder zwei?~Ein Ticket oder zwei? | एक टिकट या दो?
How much does it cost?~How much is it?~How much is this?~How much does this cost? | ¿Cuánto cuesta?~¿Cuánto es?~¿Cuánto vale? | Combien ça coûte ?~Ça coûte combien ?~C'est combien ?~Combien est-ce que ça coûte ? | Wie viel kostet das?~Was kostet das?~Wie viel kostet es? | यह कितने का है?~यह कितने की है?~इसकी कीमत क्या है?
It is too expensive.~That is too expensive.~It is very expensive. | Es demasiado caro. | C'est trop cher. | Das ist zu teuer.~Es ist zu teuer. | यह बहुत महँगा है।
The market is open today.~Today the market is open. | El mercado está abierto hoy.~Hoy el mercado está abierto. | Le marché est ouvert aujourd'hui.~Aujourd'hui, le marché est ouvert. | Der Markt ist heute offen.~Der Markt ist heute geöffnet.~Heute ist der Markt offen. | बाज़ार आज खुला है।~आज बाज़ार खुला है।
I am looking for a red shirt. | Busco una camisa roja.~Estoy buscando una camisa roja. | Je cherche une chemise rouge. | Ich suche ein rotes Hemd. | मैं एक लाल कमीज़ ढूँढ रहा हूँ।~मैं एक लाल कमीज़ ढूँढ रही हूँ।
These shoes are new. | Estos zapatos son nuevos. | Ces chaussures sont neuves.~Ces chaussures sont nouvelles. | Diese Schuhe sind neu. | ये जूते नए हैं।
The shirt is not expensive. | La camisa no es cara. | La chemise n'est pas chère. | Das Hemd ist nicht teuer. | कमीज़ महँगी नहीं है।
The blue flowers are beautiful.~The blue flowers are pretty. | Las flores azules son bonitas.~Las flores azules son hermosas. | Les fleurs bleues sont belles.~Les fleurs bleues sont jolies. | Die blauen Blumen sind schön. | नीले फूल सुंदर हैं।
I am buying three eggs.~I buy three eggs. | Compro tres huevos.~Estoy comprando tres huevos. | J'achète trois œufs. | Ich kaufe drei Eier. | मैं तीन अंडे खरीद रहा हूँ।~मैं तीन अंडे खरीद रही हूँ।
I do not have money.~I have no money.~I do not have any money. | No tengo dinero.~Yo no tengo dinero. | Je n'ai pas d'argent. | Ich habe kein Geld. | मेरे पास पैसे नहीं हैं।`,
  },
  {
    title: 'Making plans', scene: 'beach', color: 'olive',
    lessons: ['Today or tomorrow', 'Days and nights', 'Sun and rain', 'A good evening'],
    words: `
today | hoy | aujourd'hui | heute | आज
tomorrow | mañana | demain | morgen | कल
now | ahora | maintenant | jetzt | अभी
the day | el día | le jour | der Tag | दिन
the night @night | la noche | la nuit | die Nacht | रात
the week | la semana | la semaine | die Woche | हफ़्ता
the sun @sun | el sol | le soleil | die Sonne | सूरज
the rain @rain | la lluvia | la pluie | der Regen | बारिश
the beach @beach | la playa | la plage | der Strand | समुद्र तट
the music @music | la música | la musique | die Musik | संगीत
the movie~the film @movie | la película | le film | der Film | फ़िल्म
happy | feliz | heureux~heureuse | glücklich | खुश`,
    sentences: `
I am working today.~I work today.~Today I am working. | Hoy trabajo.~Trabajo hoy.~Hoy estoy trabajando.~Estoy trabajando hoy. | Je travaille aujourd'hui.~Aujourd'hui, je travaille. | Ich arbeite heute.~Heute arbeite ich. | मैं आज काम कर रहा हूँ।~मैं आज काम कर रही हूँ।~आज मैं काम कर रहा हूँ।
See you tomorrow! | ¡Hasta mañana!~¡Nos vemos mañana! | À demain ! | Bis morgen! | कल मिलते हैं!~कल मिलेंगे!
What are you doing now? | ¿Qué haces ahora?~¿Qué estás haciendo ahora? | Qu'est-ce que tu fais maintenant ?~Tu fais quoi maintenant ?~Que fais-tu maintenant ?~Qu'est-ce que vous faites maintenant ? | Was machst du jetzt?~Was machst du gerade?~Was tust du jetzt? | आप अभी क्या कर रहे हैं?~आप अभी क्या कर रही हैं?~तुम अभी क्या कर रहे हो?~अभी आप क्या कर रहे हैं?
Have a nice day!~Have a good day! | ¡Que tengas un buen día!~¡Que tenga un buen día!~¡Buen día! | Bonne journée ! | Schönen Tag noch!~Einen schönen Tag!~Schönen Tag! | आपका दिन शुभ हो!
The night is long. | La noche es larga. | La nuit est longue. | Die Nacht ist lang. | रात लंबी है।
The week has seven days.~A week has seven days.~There are seven days in a week. | La semana tiene siete días.~Una semana tiene siete días. | La semaine a sept jours.~Une semaine a sept jours. | Die Woche hat sieben Tage.~Eine Woche hat sieben Tage. | हफ़्ते में सात दिन होते हैं।
It is raining today.~Today it is raining. | Hoy llueve.~Hoy está lloviendo.~Llueve hoy.~Está lloviendo hoy. | Il pleut aujourd'hui.~Aujourd'hui, il pleut. | Es regnet heute.~Heute regnet es. | आज बारिश हो रही है।
The sun is shining.~The sun shines. | El sol brilla.~El sol está brillando. | Le soleil brille. | Die Sonne scheint. | सूरज चमक रहा है।
We are going to the beach.~We go to the beach. | Vamos a la playa.~Nosotros vamos a la playa. | Nous allons à la plage.~On va à la plage. | Wir gehen zum Strand.~Wir gehen an den Strand.~Wir fahren zum Strand.~Wir fahren an den Strand. | हम समुद्र तट जा रहे हैं।~हम समुद्र तट पर जा रहे हैं।
I like this music. | Me gusta esta música. | J'aime cette musique. | Ich mag diese Musik.~Mir gefällt diese Musik. | मुझे यह संगीत पसंद है।
We are watching a movie.~We are watching a film.~We watch a movie. | Vemos una película.~Estamos viendo una película. | Nous regardons un film.~On regarde un film. | Wir sehen einen Film.~Wir schauen einen Film. | हम एक फ़िल्म देख रहे हैं।
I am very happy. | Estoy muy feliz.~Soy muy feliz.~Estoy muy contento.~Estoy muy contenta. | Je suis très heureux.~Je suis très heureuse.~Je suis très content.~Je suis très contente. | Ich bin sehr glücklich. | मैं बहुत खुश हूँ।`,
  },
];

// Short original dialogues, keyed by unit index. Lines: speaker | English | es | fr | de | hi
export const STORIES = {
  1: {
    title: 'Hot water', lines: `
Leo | Hello. A hot tea, please. | Hola. Un té caliente, por favor. | Bonjour. Un thé chaud, s'il vous plaît. | Hallo. Einen heißen Tee, bitte. | नमस्ते। एक गरम चाय, कृपया।
Waiter | With milk? | ¿Con leche? | Avec du lait ? | Mit Milch? | दूध के साथ?
Leo | No, thank you. Without milk. | No, gracias. Sin leche. | Non, merci. Sans lait. | Nein, danke. Ohne Milch. | नहीं, धन्यवाद। दूध के बिना।
Waiter | Here is the tea. | Aquí está el té. | Voici le thé. | Hier ist der Tee. | यह रही चाय।
Leo | This is water! | ¡Esto es agua! | C'est de l'eau ! | Das ist Wasser! | यह तो पानी है!
Waiter | Yes, hot water. The tea is on the table. | Sí, agua caliente. El té está en la mesa. | Oui, de l'eau chaude. Le thé est sur la table. | Ja, heißes Wasser. Der Tee ist auf dem Tisch. | हाँ, गरम पानी। चाय मेज़ पर है।`,
    questions: [
      { after: 3, q: 'How does Leo want the tea?', a: ['Without milk', 'With milk', 'Cold'] },
      { after: 6, q: 'Where is the tea?', a: ['On the table', 'In the kitchen', 'In the water'] },
    ],
  },
  3: {
    title: 'The stowaway', lines: `
Maya | Where is my suitcase? | ¿Dónde está mi maleta? | Où est ma valise ? | Wo ist mein Koffer? | मेरा सूटकेस कहाँ है?
Leo | Is it red? | ¿Es roja? | Elle est rouge ? | Ist er rot? | क्या वह लाल है?
Maya | Yes. It is red and small. | Sí. Es roja y pequeña. | Oui. Elle est rouge et petite. | Ja. Er ist rot und klein. | हाँ। वह लाल और छोटा है।
Leo | The cat is in the suitcase. | El gato está en la maleta. | Le chat est dans la valise. | Die Katze ist im Koffer. | बिल्ली सूटकेस में है।
Maya | The cat? Is it sleeping? | ¿El gato? ¿Está durmiendo? | Le chat ? Il dort ? | Die Katze? Schläft sie? | बिल्ली? क्या वह सो रही है?
Leo | Yes. The cat wants to travel too. | Sí. El gato también quiere viajar. | Oui. Le chat veut voyager aussi. | Ja. Die Katze will auch reisen. | हाँ। बिल्ली भी यात्रा करना चाहती है।`,
    questions: [
      { after: 3, q: 'What does the suitcase look like?', a: ['Red and small', 'Blue and big', 'Red and long'] },
      { after: 6, q: 'What is the cat doing?', a: ['Sleeping in the suitcase', 'Drinking milk', 'Reading a map'] },
    ],
  },
  5: {
    title: 'Beach weather', lines: `
Leo | What are you doing today? | ¿Qué haces hoy? | Qu'est-ce que tu fais aujourd'hui ? | Was machst du heute? | आप आज क्या कर रही हैं?
Maya | I am going to the beach. | Voy a la playa. | Je vais à la plage. | Ich gehe zum Strand. | मैं समुद्र तट जा रही हूँ।
Leo | But it is raining! | ¡Pero está lloviendo! | Mais il pleut ! | Aber es regnet! | लेकिन बारिश हो रही है!
Maya | I like the rain. | Me gusta la lluvia. | J'aime la pluie. | Ich mag den Regen. | मुझे बारिश पसंद है।
Leo | And the sun? | ¿Y el sol? | Et le soleil ? | Und die Sonne? | और सूरज?
Maya | The sun is coming tomorrow. | El sol viene mañana. | Le soleil vient demain. | Die Sonne kommt morgen. | सूरज कल आएगा।`,
    questions: [
      { after: 3, q: 'What is the weather like?', a: ['It is raining', 'The sun is shining', 'It is night'] },
      { after: 6, q: 'When does Maya expect the sun?', a: ['Tomorrow', 'Now', 'In a week'] },
    ],
  },
};

// Tap-a-word hints for everything the word lists do not already cover.
// Hindi rows carry a romanisation too, for every token: token = roman = meaning.
export const GLOSS = {
  es: `soy=I am;yo=I;estás=you are;cómo=how;estoy=I am;me=me, myself;llamo=I call;es=is, it is;mi=my;una=a, one;un=a, one;grande=big;de=of, from;dónde=where;eres=you are;hablo=I speak;poco=little;español=Spanish;por=for, by;favor=favour;buenas=good;noches=nights;quisiera=I would like;tés=teas;bebo=I drink;como=I eat;roja=red;con=with;está=is, it is;libre=free;esta=this;aquí=here;la=the;el=the;las=the;los=the;fría=cold;sin=without;llega=arrives;tarde=late;necesito=I need;gira=turn;a=to, at;izquierda=left;derecha=right;larga=long;tengo=I have;pequeño=small;pequeña=small;tienes=you have;cocina=kitchen, cooks;vive=lives;durmiendo=sleeping;tiene=has;puertas=doors;comemos=we eat;en=in, on;abre=open;debajo=under;bebe=drinks;leyendo=reading;manzanas=apples;hermanos=brothers;o=or;cuánto=how much;cuesta=costs;demasiado=too;abierto=open;busco=I look for;estos=these;son=are;nuevos=new;cara=expensive;flores=flowers;azules=blue;bonitas=pretty;compro=I buy;huevos=eggs;trabajo=I work;hasta=until;qué=what;haces=you do;que=that, may;tengas=you have;buen=good;siete=seven;días=days;llueve=it rains;brilla=shines;vamos=we go;gusta=pleases;vemos=we see, we watch;muy=very;esto=this;y=and;también=also, too;quiere=wants;viajar=to travel;voy=I go;pero=but;lloviendo=raining;viene=comes`,
  fr: `je=I;suis=am;vas-tu=are you (going);comment=how;vais=go, am going;m'appelle=call myself;est=is;mon=my;ma=my;c'est=it is, this is;une=a, one;un=a, one;grande=big;tu=you;viens=come;d'où=from where;parle=speak;peu=little;français=French;s'il=if it;vous=you;plaît=pleases;au=to the;revoir=see again;bonne=good;voudrais=would like;thés=teas;bois=drink;de=of, some;mange=eat;du=some, of the;avec=with;cette=this;libre=free;voici=here is;la=the;le=the;les=the;froide=cold;chaude=hot;sans=without;où=where;en=in;retard=delay;j'ai=I have;besoin=need;d'un=of a;tournez=turn;à=to, at;gauche=left;droite=right;ici=here;longue=long;petit=small;petite=small;avez=have;cuisine=kitchen, cooks;habite=lives;dort=sleeps;a=has;portes=doors;nous=we;mangeons=eat;dans=in;ouvrez=open;sous=under;boit=drinks;lis=read, am reading;pommes=apples;frères=brothers;ou=or;combien=how much;ça=it, that;coûte=costs;trop=too;ouvert=open;cherche=look for;ces=these;sont=are;neuves=new;n'est=is not;pas=not;chère=expensive;fleurs=flowers;bleues=blue;belles=beautiful;j'achète=I buy;œufs=eggs;n'ai=have not;d'argent=of money;travaille=work;qu'est-ce=what is it;que=that;fais=do;journée=day;sept=seven;jours=days;il=it, he;elle=it, she;pleut=rains;brille=shines;allons=go;j'aime=I like;regardons=watch;très=very;sur=on;et=and;veut=wants;voyager=to travel;aussi=also, too;mais=but;vient=comes`,
  de: `ich=I;bin=am;wie=how;geht=goes;es=it;dir=for you;mir=for me;heiße=am called;ist=is;mein=my;meine=my;das=the, that;der=the;die=the;dem=the;den=the;eine=a, one;ein=a, one;einen=a, one;große=big;woher=from where;kommst=come;du=you;spreche=speak;bisschen=little bit;deutsch=German;auf=on, until;wiedersehen=seeing again;gute=good;möchte=would like;trinke=drink;esse=eat;mit=with;dieser=this;diese=this, these;frei=free;hier=here;ohne=without;wo=where;hat=has;verspätung=delay;brauche=need;abbiegen=turn off;café=café;lang=long;habe=have;klein=small;in=in;nähe=vicinity;vom=of the;haben=have;sie=you (polite), she;kocht=cooks;wohnt=lives;schläft=sleeps;türen=doors;wir=we;essen=eat;öffne=open;unter=under;trinkt=drinks;lese=read, am reading;äpfel=apples;brüder=brothers;oder=or;viel=much;kostet=costs;zu=too;offen=open;suche=look for;rotes=red;sind=are;neu=new;nicht=not;blauen=blue;blumen=flowers;schön=beautiful;kaufe=buy;eier=eggs;kein=no, not any;arbeite=work;bis=until;was=what;machst=do;schönen=nice;noch=still, yet;sieben=seven;tage=days;regnet=rains;scheint=shines;gehen=go;gehe=go;zum=to the;mag=like;sehen=see, watch;sehr=very;heißen=hot;heißes=hot;er=it, he;und=and;im=in the;will=wants to;auch=also, too;reisen=travel;aber=but;kommt=comes`,
  hi: `नमस्ते=namaste=hello;हाँ=haan=yes;धन्यवाद=dhanyavaad=thank you;नहीं=nahin=no, not;कृपया=kripya=please;ठीक=theek=fine;नाम=naam=name;दोस्त=dost=friend;शहर=shahar=city;भाषा=bhaasha=language;अलविदा=alvida=goodbye;शुभ=shubh=good, auspicious;रात्रि=raatri=night;मैं=main=I;माया=Maya=Maya (a name);लियो=Leo=Leo (a name);हूँ=hoon=am;आप=aap=you;कैसे=kaise=how;हैं=hain=are;मेरा=mera=my;है=hai=is;यह=yah=this, it;एक=ek=one, a;बड़ा=bada=big;कहाँ=kahaan=where;से=se=from;थोड़ी=thodi=a little;हिन्दी=hindi=Hindi;बोलता=bolta=speak;मेरे=mere=my;कॉफ़ी=kofi=coffee;चाय=chaay=tea;पानी=paani=water;रोटी=roti=bread;दूध=doodh=milk;सेब=seb=apple;मेज़=mez=table;मेन्यू=menyu=menu;बिल=bil=bill;चीनी=cheeni=sugar;गरम=garam=hot;ठंडा=thanda=cold;मुझे=mujhe=to me;चाहिए=chaahiye=is wanted;दो=do=two;पीता=peeta=drink;खाता=khaata=eat;लाल=laal=red;वाली=vaali=with, having;क्या=kya=what, (makes a question);खाली=khaali=free, empty;रहा=raha=(ongoing), here is;बिना=bina=without;के=ke=of;ट्रेन=tren=train;स्टेशन=steshan=station;टिकट=tikat=ticket;सड़क=sadak=street;बाएँ=baayen=left;दाएँ=daayen=right;होटल=hotal=hotel;चाबी=chaabi=key;सूटकेस=sootkes=suitcase;नक्शा=naksha=map;पास=paas=near, with;दूर=door=far;लेट=let=late;यहाँ=yahaan=here;मुड़िए=mudiye=turn;कैफ़े=kaife=café;दाईं=daayin=right-hand;तरफ़=taraf=side;लंबी=lambi=long;मेरी=meri=my;छोटा=chhota=small;आपके=aapke=your;माँ=maan=mother;पिता=pita=father;बहन=bahan=sister;भाई=bhaai=brother;बच्चा=bachcha=child;परिवार=parivaar=family;घर=ghar=house;दरवाज़ा=darvaaza=door;रसोई=rasoi=kitchen;कुत्ता=kutta=dog;बिल्ली=billi=cat;किताब=kitaab=book;ये=ye=this (respectful), these;अच्छा=achchha=good;खाना=khaana=food;बनाते=banaate=make;रहता=rahta=lives;सो=so=sleep;में=mein=in;दरवाज़े=darvaaze=doors;हम=ham=we;खाते=khaate=eat;खोलिए=kholiye=open;नीचे=neeche=under;पीती=peeti=drinks;पढ़=padh=read;तीन=teen=three;बाज़ार=baazaar=market;पैसे=paise=money;महँगा=mahanga=expensive;कमीज़=kameez=shirt;जूते=joote=shoes;नीला=neela=blue;फूल=phool=flower;अंडा=anda=egg;या=ya=or;कितने=kitne=how much;का=ka=of;बहुत=bahut=very, too;आज=aaj=today;खुला=khula=open;ढूँढ=dhoondh=look for;नए=naye=new;महँगी=mahangi=expensive;नीले=neele=blue;सुंदर=sundar=beautiful;अंडे=ande=eggs;खरीद=khareed=buy;कल=kal=tomorrow, yesterday;अभी=abhi=now;दिन=din=day;रात=raat=night;हफ़्ता=hafta=week;सूरज=sooraj=sun;बारिश=baarish=rain;समुद्र=samudra=sea;तट=tat=shore;संगीत=sangeet=music;फ़िल्म=film=movie;खुश=khush=happy;काम=kaam=work;कर=kar=do;मिलते=milte=meet;रहे=rahe=(ongoing);रही=rahi=(ongoing), here is;आपका=aapka=your;हो=ho=be, happen;हफ़्ते=hafte=week;सात=saat=seven;होते=hote=are, happen;चमक=chamak=shine;जा=ja=go;पसंद=pasand=liked;देख=dekh=watch;साथ=saath=with;तो=to=but (emphasis);पर=par=on;वह=vah=it, that;और=aur=and;भी=bhi=also, too;यात्रा=yaatra=travel;करना=karna=to do;चाहती=chaahti=wants;लेकिन=lekin=but;आएगा=aayega=will come`,
};

// Travel notes: a few plain-English pointers per unit and language.
export const NOTES = {
  es: [
    ['Spanish drops the word for "I" most of the time. "Soy Maya" already means "I am Maya".', 'There are two verbs for "to be". Use "soy" for who you are and "estoy" for how you feel.', 'Questions and exclamations open with an upside-down mark: ¿Cómo estás?'],
    ['Every noun is masculine or feminine: el café, la mesa.', '"Agua" is feminine but takes "el" because it starts with a stressed a. Its adjective stays feminine: el agua está fría.', '"Quisiera" is a polite "I would like". "Quiero" is a plain "I want".'],
    ['Use "está" to say where something is: ¿Dónde está la estación?', '"A la izquierda" is "to the left" and "a la derecha" is "to the right".', 'Say "billete" in Spain and "boleto" in most of Latin America.'],
    ['"Mi" means "my" for both genders: mi madre, mi padre.', 'Adjectives match the noun: el hotel pequeño, la familia pequeña.', '"Está durmiendo" describes something happening right now.'],
    ['Make most plurals with -s after a vowel and -es after a consonant: camisas, flores.', 'Colours usually follow the noun: una camisa roja.', 'Put "no" in front of the verb to say not: no tengo dinero.'],
    ['"Mañana" means both "tomorrow" and "morning".', '"Me gusta" literally says "it pleases me", so the thing you like is the subject.', '"Vamos a" plus a place means "we are going to".'],
  ],
  fr: [
    ['"Bonjour" works as hello for the whole day.', 'Many final consonants are silent: "suis" sounds like "swee".', 'French puts a space before ? and ! in writing. You do not need to type it here.'],
    ['"Du", "de la" and "de l\'" mean "some": du pain, de l\'eau. French does not leave this out.', '"S\'il vous plaît" is polite or plural. Use "s\'il te plaît" with friends.', 'Le and la shrink to l\' before a vowel sound: l\'eau, l\'addition.'],
    ['"Où" with an accent is "where". "Ou" without one is "or".', '"J\'ai besoin de" is "I have need of", the usual way to say "I need".', '"Vous avez un plan ?" is a statement with a rising voice, a normal spoken question.'],
    ['"Mon" and "ma" follow the thing owned, not the owner: mon père, ma mère.', 'French has one present tense, so "l\'enfant dort" covers both "sleeps" and "is sleeping".', '"C\'est" introduces people and things: c\'est ma mère.'],
    ['Plural -s is usually silent. Listen to the article: la fleur, les fleurs.', '"Ne ... pas" wraps the verb: la chemise n\'est pas chère.', 'After "pas", du and des become de: pas d\'argent.'],
    ['"À demain" means "until tomorrow".', '"Jour" is a day on the calendar. "Journée" is the day as you live it: bonne journée !', '"Heureux" is masculine and "heureuse" is feminine.'],
  ],
  de: [
    ['All German nouns start with a capital letter: der Name, die Stadt.', '"Wie geht es dir?" is literally "How goes it for you?"', 'ß is a sharp s. You can type ss here instead.'],
    ['German has three genders: der, die and das. Learn each noun with its article.', 'After "ich möchte", der-words change to einen: einen Kaffee.', '"Bitte" means please and also "you are welcome".'],
    ['"Sie" with a capital S is the polite you. "Du" is for friends.', '"Weit" is far and "nah" or "in der Nähe" is near.', 'Der Bahnhof turns into "vom Bahnhof" after "in der Nähe".'],
    ['"Mein" goes with der and das words, "meine" with die words.', 'German has one present tense: "das Kind schläft" is "sleeps" or "is sleeping".', 'Location after "in" and "unter" uses dem or der: unter dem Tisch, in der Küche.'],
    ['Plurals vary a lot: der Apfel, die Äpfel; das Ei, die Eier; der Schuh, die Schuhe.', '"Kein" says "not a" or "no": ich habe kein Geld.', '"Zu" before an adjective means "too": zu teuer.'],
    ['"Morgen" is tomorrow. "Der Morgen" is the morning.', 'The verb stays in second place: Heute arbeite ich.', '"Bis" means until: bis morgen, bis heute Abend.'],
  ],
  hi: [
    ['The verb comes last: मैं माया हूँ is literally "I Maya am".', 'आप is the polite "you" and is safe with everyone.', 'You can type answers in Devanagari or in Roman letters.'],
    ['मुझे ... चाहिए is how you ask for things. It literally says "to me ... is wanted".', 'Verbs show the speaker\'s gender: पीता हूँ (a man), पीती हूँ (a woman). Both are accepted.', 'Hindi has no words for "the" or "a". एक (one) sometimes stands in for "a".'],
    ['Hindi uses postpositions, which come after the noun: स्टेशन के पास is "near the station".', 'मेरे पास ... है means "I have", literally "near me is".', 'Start a sentence with क्या to make it a yes or no question.'],
    ['मेरा, मेरी and मेरे all mean "my". Pick the one that matches the thing owned.', 'Use हैं instead of है for parents and elders. It shows respect.', 'सो रहा है describes something happening right now.'],
    ['Masculine words ending in -ा usually change to -े in the plural: अंडा, अंडे.', 'Adjectives ending in -ा change too: महँगा, महँगी, महँगे. लाल never changes.', 'यह कितने का है? is the everyday way to ask a price.'],
    ['कल means both "tomorrow" and "yesterday". The verb tells you which.', 'मुझे ... पसंद है means "I like".', 'कल मिलते हैं is literally "tomorrow we meet".'],
  ],
};
