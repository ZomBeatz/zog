/* The questions for the quiz games. All written for ZOG, about things that stay true.
   # = a subject, a number alone = how hard, from 1 to 5. Then: question | right answer | three wrong ones | something nice to know. */
ZOG.quiz = (() => {
  const T = `
# Animals
1
How many legs does a spider have? | 8 | 6 | 10 | 12 | Insects have 6, so a spider isn't an insect.
What do you call a baby cat? | Kitten | Puppy | Calf | Lamb
Which animal is the tallest? | Giraffe | Elephant | Camel | Moose | A giraffe could look into a second floor window.
What do bees make? | Honey | Milk | Silk | Jam
Which of these birds can't fly? | Penguin | Eagle | Swan | Owl | A penguin uses its wings to swim.
2
What's the largest animal alive today? | Blue whale | African elephant | Whale shark | Giraffe | It can be as long as three buses.
What is a group of lions called? | A pride | A pack | A herd | A flock
What do giant pandas eat most of the time? | Bamboo | Fish | Honey | Nuts
Which animal is known for changing the color of its skin? | Chameleon | Hedgehog | Beaver | Zebra
What is a baby kangaroo called? | Joey | Kit | Fawn | Foal | It rides in its mother's pouch for months.
3
What do you call an animal that eats only plants? | Herbivore | Carnivore | Omnivore | Predator
Which is the fastest land animal? | Cheetah | Lion | Pronghorn | Greyhound | It can't keep that up for long.
What kind of animal is a Komodo dragon? | A lizard | A snake | A crocodile | A turtle | It's the largest lizard there is.
How many humps does a dromedary have? | 1 | 2 | 3 | None | The camel with two humps is the Bactrian camel.
Which mammal can really fly? | Bat | Flying squirrel | Sugar glider | Flying lemur | The others only glide.
4
How many hearts does an octopus have? | 3 | 1 | 2 | 8 | Two of them pump blood through the gills.
What does a snake do with its tongue? | It smells | It hears | It stings | It cools off | The tongue brings tiny bits of scent into its mouth.
What is a female fox called? | Vixen | Sow | Mare | Doe
Which of these mammals lays eggs? | Platypus | Otter | Beaver | Koala | So does the echidna.
What do you call a young swan? | Cygnet | Gosling | Eaglet | Squab
5
What is a group of crows called? | A murder | A parliament | A gaggle | A pod | A parliament is a group of owls.
What color is the blood of an octopus? | Blue | Red | Green | Black | It carries oxygen with copper instead of iron.
Which animal has fingerprints that look a lot like ours? | Koala | Raccoon | Squirrel | Otter
What do you call the home that beavers build? | A lodge | A drey | A sett | A holt | A drey is a squirrel's, a sett is a badger's, and a holt is an otter's.
Which is the largest living bird? | Ostrich | Emu | Albatross | Condor | Its eggs are the largest of any bird too.
# Space
1
Which planet do we live on? | Earth | Mars | Venus | Jupiter
What does the Earth travel around? | The Sun | The Moon | Mars | The North Star
Which planet is called the Red Planet? | Mars | Venus | Saturn | Neptune | The red is rust in its soil.
What do you call a person who travels to space? | Astronaut | Archaeologist | Architect | Acrobat
What is the Sun? | A star | A planet | A moon | A comet
2
Which planet is famous for its big rings? | Saturn | Mars | Mercury | Venus | Jupiter, Uranus and Neptune have rings too, but thin ones.
How many planets go around our Sun? | 8 | 7 | 9 | 12 | Pluto has counted as a dwarf planet since 2006.
Which planet is the largest? | Jupiter | Saturn | Neptune | Earth
Which planet is closest to the Sun? | Mercury | Venus | Mars | Earth
About how long does the Moon take to go around the Earth once? | A month | A day | A week | A year | It's about 27 days.
3
What is our galaxy called? | The Milky Way | Andromeda | The Whirlpool | The Sombrero
Who was the first person to walk on the Moon? | Neil Armstrong | Buzz Aldrin | Yuri Gagarin | John Glenn | That was in July 1969.
Which planet is the hottest? | Venus | Mercury | Mars | Jupiter | Its thick air keeps the heat in, so it's even hotter than Mercury.
What force keeps the planets going around the Sun? | Gravity | Magnetism | Friction | Wind
About how long does sunlight take to get to the Earth? | 8 minutes | 1 second | 8 hours | 1 day
4
Who was the first person in space? | Yuri Gagarin | Neil Armstrong | Alan Shepard | Valentina Tereshkova | He went once around the Earth in April 1961.
What do you call a space rock that has landed on the ground? | Meteorite | Meteor | Asteroid | Comet | A meteor is the streak of light in the sky.
Which planet spins lying on its side? | Uranus | Neptune | Saturn | Mars
What are the two moons of Mars called? | Phobos and Deimos | Titan and Rhea | Io and Europa | Oberon and Ariel
What is the Sun mostly made of? | Hydrogen | Oxygen | Iron | Carbon
5
Which is the largest moon in our solar system? | Ganymede | Titan | Europa | Our own Moon | It circles Jupiter, and it's larger than the planet Mercury.
Which star is closest to our Sun? | Proxima Centauri | Sirius | The North Star | Betelgeuse
On which planet is the volcano Olympus Mons? | Mars | Venus | Mercury | Jupiter | It's more than twice as high as Mount Everest.
What do you call the edge of a black hole? | The event horizon | The corona | The equator | The aphelion | Not even light gets back out.
Where is the Kuiper Belt? | Beyond Neptune | Between Earth and Mars | Around Saturn | Close to the Sun
# The world
1
Which ocean is the largest? | Pacific | Atlantic | Indian | Arctic
On which continent is Kenya? | Africa | Asia | Europe | South America
What is the capital of France? | Paris | London | Rome | Madrid
Which country looks like a boot on the map? | Italy | Spain | Greece | Portugal
What do you call land with water all around it? | An island | A valley | A desert | A canyon
2
Which continent is the smallest? | Australia | Europe | Antarctica | South America
What is the capital of Japan? | Tokyo | Kyoto | Osaka | Beijing
Which country is the largest? | Russia | Canada | China | The United States
In which country are the pyramids of Giza? | Egypt | Mexico | Greece | Iraq
Which continent is the coldest? | Antarctica | Europe | Asia | North America
3
What is the capital of Australia? | Canberra | Sydney | Melbourne | Perth
Which mountain is the highest above the sea? | Mount Everest | K2 | Kilimanjaro | Denali
Which river flows through London? | Thames | Seine | Danube | Rhine
What is the capital of Canada? | Ottawa | Toronto | Montreal | Vancouver
Which is the largest hot desert? | Sahara | Gobi | Kalahari | Mojave | It's about as large as the United States.
4
What is the capital of Brazil? | Brasilia | Rio de Janeiro | Sao Paulo | Salvador
In which country is Machu Picchu? | Peru | Mexico | Chile | Bolivia | The Inca built it high up in the mountains.
In which water do you float without even trying, because it's so salty? | The Dead Sea | The Red Sea | The Black Sea | The Yellow Sea
Which country is the smallest? | Vatican City | Monaco | San Marino | Malta
Which of these countries does the equator run through? | Ecuador | Mexico | Egypt | Chile | Ecuador is even named after it.
5
What is the capital of New Zealand? | Wellington | Auckland | Christchurch | Hamilton
Which lake is the deepest? | Lake Baikal | Lake Superior | Lake Victoria | Lake Tanganyika | It's in Siberia, and more than a mile deep.
Which two countries share the longest border? | Canada and the United States | Russia and China | Argentina and Chile | India and Bangladesh
What is the capital of Morocco? | Rabat | Casablanca | Marrakesh | Fez
Which sea has no coast at all? | The Sargasso Sea | The Coral Sea | The Baltic Sea | The Bering Sea | It lies in the middle of the Atlantic, with ocean currents all around it.
# The body
1
What pumps the blood through your body? | The heart | The lungs | The stomach | The liver
What do you breathe with? | Lungs | Kidneys | Stomach | Liver
Which part of you does the thinking? | The brain | The heart | The spine | The ears
Which bones protect your heart and lungs? | Ribs | Shins | Hips | Fingers
What do you use to taste? | The tongue | The elbow | The knee | The chin
2
What is the colored part of the eye called? | Iris | Pupil | Retina | Eyelid
What do you call the place where two bones meet? | A joint | A muscle | A nerve | A vein
What is the largest organ of the body? | The skin | The liver | The brain | The heart
Which teeth at the front do you bite with? | Incisors | Molars | Wisdom teeth | Premolars
How many senses do people usually count? | 5 | 3 | 4 | 8 | Seeing, hearing, smelling, tasting and feeling. Balance is often called the sixth.
3
About how many bones does a grown-up have? | 206 | 106 | 306 | 406 | Babies have more, and some of them grow together.
Which bone is the longest? | The thigh bone | The shin bone | The upper arm | The collarbone
What carries the oxygen in your blood? | Red blood cells | White blood cells | Platelets | Vitamins
What do your kidneys do? | They clean the blood | They digest food | They pump blood | They store air
Which vitamin does your skin make in the sun? | Vitamin D | Vitamin C | Vitamin A | Vitamin B12
4
Where is the smallest bone of your body? | In the ear | In the nose | In the little toe | In the hand | It's called the stirrup, and it's smaller than a grain of rice.
What joins your muscles to your bones? | Tendons | Ligaments | Veins | Nerves | Ligaments join one bone to another.
What is the largest artery called? | Aorta | Femoral artery | Carotid artery | Pulmonary artery
What does the pancreas make? | Insulin | Bile | Tears | Earwax | Bile comes from the liver.
How many chambers does your heart have? | 4 | 2 | 3 | 6
5
What is the medical name of the kneecap? | Patella | Tibia | Clavicle | Scapula | The tibia is the shin bone, and the scapula is the shoulder blade.
Which blood type can be given to almost anyone? | O negative | AB positive | A positive | B negative
Which part of the brain helps you keep your balance? | Cerebellum | Hippocampus | Frontal lobe | Hypothalamus
What is the hardest thing in the human body? | Tooth enamel | Bone | Fingernail | Cartilage
Where in the body is the cochlea? | In the ear | In the eye | In the knee | In the throat | It looks like a tiny snail shell.
# Science
1
What does ice turn into when it melts? | Water | Steam | Snow | Salt
What do green plants need besides water and air? | Light | Sugar | Music | Butter
Which of these sticks to a magnet? | An iron nail | A wooden spoon | A plastic cup | A paper bag
What does a thermometer measure? | How warm it is | How late it is | How heavy it is | How loud it is
What do you call rain that's frozen into hard balls? | Hail | Fog | Dew | Mist
2
At how many degrees Fahrenheit does water freeze? | 32 | 0 | 100 | 212 | In Celsius that's 0.
What makes very small things look big? | A microscope | A telescope | A periscope | A stethoscope
What is H2O? | Water | Oxygen | Salt | Air
Which gas do plants take in? | Carbon dioxide | Helium | Neon | Hydrogen
Who studies fossils? | A paleontologist | A meteorologist | A cardiologist | An astronomer
3
What is the middle of an atom called? | Nucleus | Electron | Orbit | Molecule
Which of these is the fastest? | Light | Sound | A rocket | A bullet
What is the chemical symbol for gold? | Au | Go | Ag | Gd | It comes from aurum, the Latin word for gold.
Who came up with the three laws of motion? | Isaac Newton | Albert Einstein | Charles Darwin | Galileo Galilei
What do you call the energy of something that moves? | Kinetic | Chemical | Nuclear | Solar
4
Which gas is there most of in the air? | Nitrogen | Oxygen | Carbon dioxide | Argon | It's about 78 percent. Oxygen is about 21.
What does the pH scale tell you? | How acidic something is | How heavy something is | How hot something is | How old something is
Which metal is liquid at room temperature? | Mercury | Lead | Tin | Zinc
Which element is the lightest? | Hydrogen | Helium | Lithium | Oxygen
What is it called when something solid turns straight into gas? | Sublimation | Condensation | Filtration | Erosion | Dry ice does that.
5
Who discovered penicillin? | Alexander Fleming | Louis Pasteur | Marie Curie | Edward Jenner | In 1928, when mold got into one of his dishes.
What do you measure in ohms? | Electrical resistance | Loudness | Air pressure | Brightness
Which element has the symbol K? | Potassium | Krypton | Calcium | Phosphorus | From kalium, its Latin name.
About how cold is absolute zero, in Celsius? | -273 | -100 | -50 | -1,000 | Nothing can get colder than that.
Which of these has no electric charge? | Neutron | Proton | Electron | Ion
# History
1
Who was the first president of the United States? | George Washington | Abraham Lincoln | Thomas Jefferson | John Adams
Who wore armor and lived in castles? | Knights | Pirates | Cowboys | Cavemen
What did the ancient Egyptians build for their kings? | Pyramids | Igloos | Lighthouses | Windmills
What did people write with before there were ballpoint pens? | Quills | Chopsticks | Matches | Straws
What did the Vikings travel in? | Longships | Submarines | Steam trains | Hot air balloons
2
In which year did Columbus first sail to the Americas? | 1492 | 1776 | 1215 | 1620
Who was the US president during the Civil War? | Abraham Lincoln | George Washington | Theodore Roosevelt | Andrew Jackson
Which ship hit an iceberg and sank in 1912? | Titanic | Mayflower | Santa Maria | Lusitania
Which wall came down in 1989? | The Berlin Wall | The Great Wall of China | Hadrian's Wall | The walls of Troy
What were the kings of ancient Egypt called? | Pharaohs | Emperors | Shoguns | Czars
3
In which year was the Declaration of Independence signed? | 1776 | 1492 | 1812 | 1865
Which city was buried when Mount Vesuvius erupted in the year 79? | Pompeii | Rome | Athens | Carthage
Which empire built the Colosseum? | The Roman Empire | The Ottoman Empire | The Persian Empire | The Inca Empire
Who made the first flight in an airplane with an engine? | The Wright brothers | Charles Lindbergh | Amelia Earhart | Louis Bleriot | In 1903, and it lasted 12 seconds.
What was the trade route between China and Europe called? | The Silk Road | The Oregon Trail | The Appian Way | The Royal Mile
4
Who was the first woman to win a Nobel Prize? | Marie Curie | Florence Nightingale | Ada Lovelace | Rosalind Franklin | And later she won a second one.
In which country did the Renaissance begin? | Italy | France | England | Spain
What did King John of England agree to in 1215? | Magna Carta | The Bill of Rights | The Mayflower Compact | The Domesday Book
In which year did World War I begin? | 1914 | 1918 | 1939 | 1905
Who led the Montgomery bus boycott? | Martin Luther King Jr. | Malcolm X | Frederick Douglass | Booker T. Washington | It began after Rosa Parks was arrested in 1955.
5
Who was the last queen of ancient Egypt? | Cleopatra | Nefertiti | Hatshepsut | Boudica
Which war ended with the Treaty of Versailles? | World War I | World War II | The Crimean War | The Seven Years' War
Which city used to be called Constantinople? | Istanbul | Athens | Cairo | Damascus
Who started printing books with metal letters in Europe? | Johannes Gutenberg | Leonardo da Vinci | Martin Luther | Galileo Galilei | Around 1450.
Who founded the Mongol Empire? | Genghis Khan | Kublai Khan | Attila | Julius Caesar | Kublai Khan was his grandson.
# Food
1
What is cheese made from? | Milk | Flour | Eggs | Rice
Which fruit is long, yellow and has to be peeled? | Banana | Cherry | Grape | Plum
What is popcorn made from? | Corn | Rice | Wheat | Beans
What is the main thing in guacamole? | Avocado | Peas | Cucumber | Spinach
Which vegetable makes you cry when you cut it? | Onion | Carrot | Potato | Lettuce
2
Which country does sushi come from? | Japan | Thailand | Italy | Mexico
What do you call dried plums? | Prunes | Raisins | Currants | Dates | Raisins are dried grapes.
What is tofu made from? | Soybeans | Potatoes | Almonds | Corn
What makes bread dough rise? | Yeast | Salt | Oil | Sesame
Which fruit has its seeds on the outside? | Strawberry | Blueberry | Kiwi | Watermelon
3
What is hummus made from? | Chickpeas | Lentils | Peanuts | Eggplant
Which pasta looks like little bow ties? | Farfalle | Penne | Fusilli | Rigatoni | Farfalle is Italian for butterflies.
Which plant does chocolate come from? | Cacao | Coffee | Vanilla | Sugar cane
Which country does feta cheese come from? | Greece | France | Switzerland | Spain
What is risotto made with? | Rice | Potatoes | Noodles | Lentils
4
Which spice costs the most by weight? | Saffron | Vanilla | Cinnamon | Black pepper | It comes from a crocus, and each flower gives only three threads.
What makes curry powder yellow? | Turmeric | Paprika | Cumin | Cinnamon
What is the fifth taste called, besides sweet, sour, salty and bitter? | Umami | Wasabi | Tempura | Panko | Mushrooms and ripe cheese have a lot of it.
Which country grows the most coffee? | Brazil | Colombia | Ethiopia | Kenya
What is nori? | Seaweed | Fish eggs | Rice vinegar | Pickled ginger
5
What is ghee? | Clarified butter | Goat cheese | Rice flour | Fish sauce
What kind of plant does vanilla come from? | An orchid | A palm | A cactus | A fern
Which fruit smells so strong that some hotels don't allow it? | Durian | Lychee | Papaya | Mangosteen
What do you call meat that's cooked slowly in its own fat? | Confit | Carpaccio | Ceviche | Tartare
What is couscous made from? | Wheat | Corn | Rice | Potatoes | It looks like a grain, but it's really tiny pieces of pasta.
# Words
1
What is the opposite of hot? | Cold | Warm | Dry | Wet
Which word rhymes with cat? | Hat | Cup | Dog | Cot
How many letters are there in the English alphabet? | 26 | 24 | 25 | 30
Which of these letters is a vowel? | E | B | T | S
What do you call someone who writes books? | Author | Actor | Tailor | Pilot
2
What do you call words that mean the opposite of each other? | Antonyms | Synonyms | Rhymes | Nouns
What kind of word is "run" in "I run home"? | Verb | Noun | Adjective | Pronoun
Which word is spelled right? | Because | Becuase | Becouse | Becase
What does "enormous" mean? | Very big | Very old | Very loud | Very far
Who wrote "Romeo and Juliet"? | William Shakespeare | Charles Dickens | Jane Austen | Mark Twain
3
Which word is spelled right? | Necessary | Neccessary | Necesary | Neccesary
What do you call a word like "level" that's the same backward? | Palindrome | Anagram | Acronym | Synonym
How do you say thank you in Spanish? | Gracias | Merci | Danke | Grazie | Merci is French, danke is German, and grazie is Italian.
What is a haiku? | A short poem | A paper bird | A kind of robe | A sad song | It comes from Japan, with 5, 7 and 5 syllables.
What does "nocturnal" mean? | Active at night | Living in water | Eating meat | Sleeping all winter
4
What do you call "as brave as a lion"? | A simile | A pun | A rhyme | A riddle
Which language has the most native speakers? | Mandarin Chinese | English | Spanish | Hindi
What does "ambidextrous" mean? | Good with both hands | Good with words | Afraid of heights | Speaking two languages
What does "e.g." stand for? | For example | That is | And so on | In other words | It's short for the Latin exempli gratia.
What is the plural of "crisis"? | Crises | Crisises | Crisis | Crisi
5
What do you call a word that sounds like what it means, like "buzz"? | Onomatopoeia | Alliteration | Oxymoron | Personification
Which word is spelled right? | Accommodate | Accomodate | Acommodate | Acomodate
What is the fear of spiders called? | Arachnophobia | Claustrophobia | Acrophobia | Agoraphobia
Which language does the word "kindergarten" come from? | German | Dutch | Swedish | French | It means a garden for children.
What does "ubiquitous" mean? | Found everywhere | Very rare | Easily angry | Hard to see
# Numbers
1
What is 7 + 8? | 15 | 14 | 16 | 17
How many sides does a triangle have? | 3 | 4 | 5 | 6
How many minutes are there in an hour? | 60 | 24 | 100 | 30
What is half of 20? | 10 | 5 | 12 | 15
How many is a dozen? | 12 | 10 | 6 | 20
2
What is 9 x 6? | 54 | 56 | 45 | 63
How many degrees does a right angle have? | 90 | 45 | 180 | 100
How many sides does a hexagon have? | 6 | 5 | 7 | 8
What is 25 percent of 80? | 20 | 25 | 16 | 40
How many faces does a cube have? | 6 | 4 | 8 | 12
3
Which number is the Roman numeral L? | 50 | 5 | 100 | 500
What is the square root of 144? | 12 | 14 | 11 | 16
What do the angles of a triangle add up to, in degrees? | 180 | 90 | 270 | 360
What is 3/4 as a decimal? | 0.75 | 0.34 | 0.7 | 1.33
A $40 shirt is 30 percent off. What does it cost? | $28 | $30 | $12 | $10
4
What is 2 to the 8th power? | 256 | 128 | 512 | 16
Which number comes next: 1, 1, 2, 3, 5, 8? | 13 | 11 | 12 | 16 | Each number is the sum of the two before it.
What is 15 x 15? | 225 | 215 | 250 | 205
How likely is it to roll two sixes with two dice? | 1 in 36 | 1 in 12 | 1 in 6 | 1 in 24
What is the only even prime number? | 2 | 4 | 6 | 10
5
How many zeros are there in a billion? | 9 | 6 | 12 | 10
What do the numbers from 1 to 100 add up to? | 5,050 | 5,000 | 10,100 | 4,950 | 50 pairs of 101: 1 + 100, 2 + 99, and so on.
Which of these is a prime number? | 97 | 91 | 87 | 51 | 91 is 7 x 13, 87 is 3 x 29, and 51 is 3 x 17.
What is 6 x 5 x 4 x 3 x 2 x 1? | 720 | 620 | 360 | 5,040
The short sides of a right triangle are 5 and 12. How long is the long side? | 13 | 17 | 15 | 14 | 25 + 144 = 169, and that's 13 x 13.
# Art and music
1
What do you get from red and yellow paint? | Orange | Green | Purple | Brown
Which instrument has black and white keys? | Piano | Guitar | Trumpet | Violin
What do you do in origami? | Fold paper | Bake bread | Dance | Knit
Which of these do you hit to play it? | Drum | Flute | Harp | Violin
What does a painter mix the colors on? | A palette | An easel | A frame | A pedestal
2
How many strings does an ordinary guitar have? | 6 | 4 | 5 | 8
Who painted the Mona Lisa? | Leonardo da Vinci | Michelangelo | Vincent van Gogh | Pablo Picasso
Which of these do you blow into? | Trumpet | Cello | Harp | Xylophone
What does a conductor do? | Leads the orchestra | Tunes the piano | Sells the tickets | Builds violins
What do you call a statue maker? | Sculptor | Composer | Weaver | Potter
3
Who painted "The Starry Night"? | Vincent van Gogh | Claude Monet | Rembrandt | Salvador Dali
Which composer went on writing music after he went deaf? | Ludwig van Beethoven | Wolfgang Amadeus Mozart | Johann Sebastian Bach | Frederic Chopin
What do you call a picture that artists make of themselves? | Self-portrait | Landscape | Still life | Mural
How many musicians are there in a quartet? | 4 | 3 | 5 | 8
In which museum is the Mona Lisa? | The Louvre | The Prado | The Uffizi | The British Museum | That's in Paris.
4
What does "forte" mean in music? | Loud | Soft | Slow | Fast | Soft is piano, and a piano is really a pianoforte, a soft-loud.
Who painted the ceiling of the Sistine Chapel? | Michelangelo | Raphael | Leonardo da Vinci | Sandro Botticelli | It took him four years.
Who is known for painting water lilies? | Claude Monet | Edgar Degas | Paul Cezanne | Henri Matisse
How many keys does a full piano have? | 88 | 76 | 64 | 96 | 52 white ones and 36 black ones.
What do you call a picture made of little bits of stone or glass? | Mosaic | Fresco | Etching | Tapestry
5
Who composed "The Four Seasons"? | Antonio Vivaldi | Johann Sebastian Bach | George Frideric Handel | Joseph Haydn
Which art movement did Salvador Dali belong to? | Surrealism | Impressionism | Cubism | Baroque
What does "a cappella" mean? | Singing without instruments | Playing very softly | Dancing in pairs | Playing by heart
Which of these sounds the lowest? | Double bass | Cello | Viola | Violin
Who painted "Girl with a Pearl Earring"? | Johannes Vermeer | Rembrandt | Peter Paul Rubens | Jan van Eyck
# Sports and games
1
How many players of one soccer team are on the field? | 11 | 9 | 10 | 12
What do you hit the ball with in tennis? | A racket | A bat | A club | A stick
In which sport do you throw a ball through a hoop? | Basketball | Volleyball | Golf | Hockey
Which chess piece do you have to trap to win? | The king | The queen | A knight | A pawn
What do swimmers wear over their eyes? | Goggles | Visors | Mitts | Fins
2
How many points is a touchdown, without the extra kick? | 6 | 7 | 3 | 5
How many rings are there on the Olympic flag? | 5 | 4 | 6 | 7
How many pins do you bowl at? | 10 | 9 | 12 | 8
Which sport has home runs? | Baseball | Tennis | Soccer | Rugby
How many squares does a chessboard have? | 64 | 100 | 81 | 49
3
About how many miles long is a marathon? | 26 | 13 | 20 | 31 | 26.2, to be exact.
In which sport do you hit a shuttlecock? | Badminton | Squash | Lacrosse | Croquet
Which chess piece can jump over the others? | The knight | The bishop | The rook | The queen
What is one stroke under par called in golf? | Birdie | Eagle | Bogey | Mulligan | An eagle is two under.
What do the opposite sides of a die add up to? | 7 | 6 | 8 | 9
4
In which country did the Olympic Games begin? | Greece | Italy | France | Egypt
What are three strikes in a row called in bowling? | A turkey | An eagle | A hat trick | A spare
What is the highest score you can get in a game of bowling? | 300 | 200 | 250 | 500
What do you call zero points in tennis? | Love | Nil | Deuce | Blank
In which sport do two people push each other out of a ring on the floor? | Sumo | Fencing | Curling | Polo
5
How many players does a rugby union team have on the field? | 15 | 13 | 11 | 12
What's the most you can score with three darts? | 180 | 150 | 200 | 120
Which chess move do a king and a rook make together? | Castling | Promotion | En passant | Checkmate
How many tiles are there in a double-six set of dominoes? | 28 | 21 | 36 | 24
How many events are there in a decathlon? | 10 | 7 | 5 | 12 | A heptathlon has 7, and a pentathlon has 5.
# Nature
1
Which season comes after winter? | Spring | Summer | Fall | Winter again
What does a caterpillar turn into? | A butterfly or a moth | A beetle | A worm | A spider
What falls from the clouds when it's very cold? | Snow | Sand | Dew | Leaves
What do you see when the sun shines through the rain? | A rainbow | An eclipse | A tornado | A shooting star
What is the outside of a tree called? | Bark | Skin | Shell | Fur
2
How does a plant drink? | Through its roots | Through its flowers | Through its thorns | Through its seeds
What do you call a mountain that can spit out lava? | A volcano | A glacier | A canyon | A geyser
Which tree grows from an acorn? | Oak | Maple | Pine | Birch
What do you call a spinning funnel of wind? | A tornado | A blizzard | A monsoon | A drought
What do you call trees that stay green all year? | Evergreens | Saplings | Shrubs | Hedges
3
How can you tell how old a tree was when you see the stump? | Count its rings | Measure the bark | Count its roots | Smell the wood
What makes leaves green? | Chlorophyll | Nectar | Resin | Pollen
Why do you see the lightning before you hear the thunder? | Light is faster than sound | Thunder starts later | Clouds block the sound | Ears are slow
What is hot melted rock called while it's still under the ground? | Magma | Lava | Basalt | Ash | Once it comes out, it's lava.
What do you call it when an animal sleeps all winter? | Hibernation | Migration | Pollination | Vacation
4
Which of these plants grows the fastest? | Bamboo | Oak | Cactus | Rose | Some kinds grow nearly three feet in a day.
What kind of rock does cooled lava turn into? | Igneous | Sedimentary | Metamorphic | Fossil
Which trees grow the tallest? | Redwoods | Oaks | Palms | Maples | The tallest one is taller than a 30-story building.
What causes the tides, more than anything else? | The Moon | The wind | Earthquakes | Rivers
Which clouds bring thunderstorms? | Cumulonimbus | Cirrus | Stratus | Cirrocumulus
5
Which is the hardest natural mineral? | Diamond | Quartz | Topaz | Ruby
What do you call the stone icicles that hang from the roof of a cave? | Stalactites | Stalagmites | Moraines | Geodes | They hold on tight to the ceiling. Stalagmites grow up from the floor.
What was the name of the one big continent that broke apart? | Pangaea | Atlantis | Oceania | Eurasia
About how much of the Earth is covered by water? | 71 percent | 51 percent | 31 percent | 91 percent
What does a mycologist study? | Mushrooms | Birds | Shells | Mosses
`;
  /* True or false: the statement | 1 or 0 | why. */
  const F = `
Lightning never strikes the same place twice. | 0 | It often does, above all on tall buildings.
Bananas grow on plants that aren't really trees. | 1 | The banana plant is a giant herb, without any wood.
Goldfish forget everything after three seconds. | 0 | They can remember things for months.
Honey can stay good for thousands of years. | 1 | It has hardly any water, so nothing can grow in it.
You can see the Great Wall of China from the Moon. | 0 | From the Moon you can't make out any building at all.
A snail can have thousands of teeth. | 1 | Tiny ones, in rows on a tongue that works like a file.
Bats are blind. | 0 | All bats can see, and some of them see very well.
Sound travels faster in water than in air. | 1 | More than four times as fast.
Chameleons change color mostly to hide. | 0 | Mostly it shows their mood, and helps them warm up or cool off.
A day on Venus is longer than a year on Venus. | 1 | It spins around once in 243 days, and goes around the Sun in 225.
Bulls get angry when they see red. | 0 | Bulls can't see red. It's the waving that bothers them.
An ostrich's eye is bigger than its brain. | 1 | The eye is about two inches across.
People only use ten percent of their brains. | 0 | We use all of it, even while we sleep.
Some turtles can breathe through their rear end. | 1 | It helps them stay under the ice all winter.
Ostriches stick their heads in the sand when they're scared. | 0 | They lie flat on the ground, or they run.
Water can boil and freeze at the same time. | 1 | At just the right pressure and temperature. It's called the triple point.
Cracking your knuckles gives you arthritis. | 0 | The pop is a gas bubble, and studies didn't find any harm.
A bolt of lightning is hotter than the surface of the Sun. | 1 | About five times as hot.
Camels keep water in their humps. | 0 | The humps are fat. It's food for the road.
Scotland's national animal is the unicorn. | 1 | It has been on the royal coat of arms for hundreds of years.
Vikings wore helmets with horns. | 0 | Nobody ever found one. An opera made the idea famous.
Octopuses have blue blood. | 1 | Theirs carries oxygen with copper.
Mount Everest is the closest point to space. | 0 | The Earth bulges at the equator, so the top of Chimborazo in Ecuador sticks out the farthest.
Wombats make poop shaped like cubes. | 1 | That way it doesn't roll away.
Toads give you warts. | 0 | Warts come from a virus that people give each other.
There are more trees on Earth than stars in the Milky Way. | 1 | About three trillion trees, and a few hundred billion stars.
Sugar makes children wild. | 0 | In tests nobody could tell who had had the sugar.
Strawberries aren't true berries, but bananas are. | 1 | For a botanist, a berry grows from one flower with one ovary.
Hair and nails keep growing after death. | 0 | The skin dries and pulls back, so it only looks that way.
Polar bears have black skin. | 1 | And their hairs are see-through, not white.
The Sun is yellow. | 0 | It's white. Our air makes it look yellow.
Sloths can hold their breath longer than most dolphins. | 1 | Up to 40 minutes, because they can slow down their hearts.
Glass is a very slow liquid. | 0 | It's solid. Old windows are thicker at the bottom because of the way they were made.
Sharks were around before there were trees. | 1 | By about 50 million years.
Dogs only see black and white. | 0 | They see blue and yellow, but red and green look alike to them.
A group of flamingos is called a flamboyance. | 1
The Earth is closest to the Sun in July. | 0 | It's closest in early January. The seasons come from the tilt of the Earth.
A cloud can weigh more than a million pounds. | 1 | All of it in tiny drops that float.
Touching a baby bird makes its mother leave it. | 0 | Most birds hardly smell anything. They come right back.
Some mushrooms glow in the dark. | 1 | More than 70 kinds of them do.
`;
  let S = null, B = null; const cut = t => t.split('|').map(q => q.trim());
  const load = () => { if (S) return S; S = []; let q = null, l = 0; for (const t of T.trim().split('\n')) { if (t[0] === '#') { q = { name: t.slice(2), at: [[], [], [], [], []] }; S.push(q); } else if (/^\d$/.test(t)) l = +t - 1; else { const [ask, yes, a, b, c, why] = cut(t); q.at[l].push({ ask, all: [yes, a, b, c], why: why || '' }); } } return S; };
  return { get list() { return load(); }, get tf() { return B = B || F.trim().split('\n').map(t => { const [ask, yes, why] = cut(t); return { ask, yes: +yes, why: why || '' }; }); } };
})();

/* ---------- One question after the other, with four answers to choose from. Used by Triviper and Flagmingo ---------- */
{
const { shuffle, rng, caption } = ZOG, W = 10;
/** Writes text over as many lines as it takes, in the middle of a box. Gives back how big the letters became. */
ZOG.quiz.write = (c, text, x, y, w, h, most, col, weight = 700) => { let z = most, L = []; c.textAlign = 'center'; c.textBaseline = 'middle'; for (; z > .2; z -= .03) { c.font = `${weight} ${z}px system-ui, Roboto, sans-serif`; L = ['']; for (const q of text.split(' ')) { const t = L[L.length - 1] ? L[L.length - 1] + ' ' + q : q; if (c.measureText(t).width <= w) L[L.length - 1] = t; else L.push(q); } if (L.length * z * 1.24 <= h && L.every(t => c.measureText(t).width <= w)) break; } c.fillStyle = col; L.forEach((t, i) => c.fillText(t, x + w / 2, y + h / 2 + (i - (L.length - 1) / 2) * z * 1.24)); return z; };
/** The numbers of a list in a random order that only comes around again once all of them have been there. */
ZOG.quiz.walk = (n, salt, from, count) => Array.from({ length: count }, (_, i) => { const k = from + i, lap = Math.floor(k / n); return shuffle(rng(n * 7919 + salt + lap * 31337), Array.from({ length: n }, (_, j) => j))[k % n]; });
ZOG.quiz.heart = (c, x, y, z, col) => { c.fillStyle = col; c.fill(ZOG.path(`M${x} ${y + z * .95}C${x - z * 1.5} ${y} ${x - z * .9} ${y - z * 1.1} ${x} ${y - z * .3}C${x + z * .9} ${y - z * 1.1} ${x + z * 1.5} ${y} ${x} ${y + z * .95}z`)); };
/* o.levels: n = how many questions, hearts = how many mistakes you can make, time = seconds for each one, endless. o.deal gives the numbers of the questions, o.item what belongs to a number: { ask, all: [the right answer, the wrong ones], why, pic, faces }. */
ZOG.asker = o => {
  const LV = o.levels, of = p => LV[p.L], misses = s => s.a.filter(k => k !== 0).length, right = s => s.a.length - misses(s), left = (p, s) => of(p).hearts - misses(s), at = s => s.show ? s.a.length - 1 : s.a.length, item = (p, s) => o.item(p.q[at(s)], p), order = (p, s) => { const q = item(p, s); return q.all.length === 2 ? q.flip ? [1, 0] : [0, 1] : shuffle(rng(p.z + at(s) * 7919), [0, 1, 2, 3]); };
  const end = (p, s) => !s.show && (left(p, s) <= 0 || s.a.length >= p.q.length), flat = (p, s) => end(p, s) && left(p, s) <= 0;
  ZOG.add({
    noTime: true, noUndo: true, room: true, unit: 'round', keys: 'Press 1 to 4 for an answer, and Enter for the next one.', clock: () => '', ...Object.fromEntries(['id', 'name', 'kind', 'goal', 'theme', 'art', 'rules', 'trial', 'keys'].filter(k => o[k] !== undefined).map(k => [k, o[k]])),
    levels: Object.fromEntries(Object.entries(LV).map(([k, L]) => [k, { ...Object.fromEntries(['name', 'info', 'head', 'little', 'endless'].filter(q => L[q] !== undefined).map(q => [q, L[q]])), ...(L.endless ? { best: n => n ? `best: ${n} right` : '' } : {}) }])),
    make: (r, L, breathe, num) => ({ L, z: Math.floor(r() * 1e9), q: o.deal(r, LV[L], num, L) }), start: (p, R = {}) => ({ a: [], ...(of(p).endless ? { best: R.peak || 0 } : {}) }),
    won: (p, s) => of(p).endless ? end(p, s) : end(p, s) && !flat(p, s), lost: (p, s) => !of(p).endless && flat(p, s) && `That was your last heart. You had ${right(s)} of ${p.q.length} right.`,
    points: (p, s) => right(s), tell: n => n + ' right', miles: (p, s) => (p.endless || of(p).endless) && [s.a ? right(s) : 0, [10, 20, 35, 50, 75, 100], n => `at ${n} right answers`],
    rate: (p, s) => of(p).endless ? 0 : [misses(s) === 0 ? 3 : misses(s) * 2 <= of(p).hearts ? 2 : 1, 'Get every one right for all three stars.'],
    status: (p, s) => { if (s.show) return s.a[s.a.length - 1] === 0 ? 'That\'s right!' : s.a[s.a.length - 1] < 0 ? 'Time\'s up!' : 'Not this time.'; const n = left(p, s); return !s.a.length ? `${of(p).endless ? 'How far do you get?' : `${p.q.length} questions.`} You can miss ${n - 1 === 1 ? 'one' : n - 1}.` : n === 1 ? 'Your last heart. Careful!' : `${right(s)} right so far.`; },
    extra: (p, s) => of(p).endless ? `${right(s)} right${right(s) > (s.best || 0) && right(s) ? ', your best so far!' : s.best ? `. Your best is ${s.best}.` : '.'}` : misses(s) ? `${right(s)} of ${p.q.length} right.` : `All ${p.q.length} right. Wow!`,
    hint: (p, s) => { if (s.show) return { text: 'Press Next to go on.', label: '' }; if (s.cut) return { text: 'Two of them are gone already. It\'s one of the others.', label: '' }; const q = item(p, s); return q.all.length === 2 ? { text: 'Do you want me to take the wrong one away?', label: 'Take it away', act: s => { s.cut = [1]; } } : { text: 'I can take two wrong answers away.', label: 'Take two away', act: s => { s.cut = shuffle(rng(p.z + at(s)), [1, 2, 3]).slice(0, 2); } }; },
    view(G) {
      const { p, pad } = G, L = of(p), still = ZOG.still(), wide = G.tall && G.tall < .9; pad.innerHTML = '<div class="asks"><button class="key"></button><button class="key"></button><button class="key"></button><button class="key"></button></div><div class="asknext"><button class="key go">Next</button></div>'; const B = [...pad.querySelectorAll('.asks .key')], next = pad.querySelector('.go'), H = wide ? Math.max(6, Math.min(9.5, G.tall * W)) : ZOG.filled(G, W, 6.4, 12, 9);
      let raf = 0, used = 0, was = 0, on = !L.time, seen = '', t0 = 0, last = G.s; const now = () => performance.now();
      const paint = ZOG.sketch(G, W, H, c => {
        const s = G.s, over = end(p, s), q = over ? null : item(p, s), t = now(), k = s.a[s.a.length - 1], n = Math.max(L.hearts, 1), g = G.g.theme; c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.roundRect(0, 0, W, .95, .3); c.fill(); for (let i = 0; i < n; i++) ZOG.quiz.heart(c, .5 + i * .66, .47, .24, i < left(p, s) ? '#ff5a5f' : 'rgba(255,255,255,.22)'); caption(c, L.endless ? `Question ${at(s) + 1}` : `${Math.min(p.q.length, at(s) + 1)} of ${p.q.length}`, W / 2 + .4, .5, .56, '#fff', null); caption(c, `${right(s)} right`, W - .35, .5, .5, '#ffe27a', null, 'right');
        const S = Math.min(2.1, H * .2), y = 1.15, h = H - y - S - .1, line = !s.show && L.time && on ? Math.max(0, 1 - used / L.time / 1000) : 0; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(0, y, W, h, .4); c.fill(); if (line) { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(.4, y + h - .28, W - .8, .14); c.fillStyle = line < .3 ? '#d8362f' : '#2d9c5a'; c.fillRect(.4, y + h - .28, (W - .8) * line, .14); }
        if (!on) { caption(c, s.a.length ? 'Paused' : 'Ready?', W / 2, y + h * .4, 1, '#2a2438', null); ZOG.quiz.write(c, `You have ${L.time} seconds for each one.`, .5, y + h * .55, W - 1, h * .3, .55, '#5a5270', 600); } else if (!end(p, s) || s.show) {
          const P = q.pic ? h * (s.show && q.why ? .58 : .7) : 0; if (q.pic) { const top = y + .15 + (h - P) * .36; ZOG.quiz.write(c, q.ask, .4, y + .12, W - .8, (h - P) * .36, .55, '#2a2438'); q.pic(c, .5, top + .08, W - 1, P - .2); if (s.show) { const a = k === 0 ? q.all[0] : `It's ${q.all[0]}.`; ZOG.quiz.write(c, a, .4, top + P, W - .8, .62, .55, k === 0 ? '#1f7a45' : '#b3261e', 800); if (q.why) ZOG.quiz.write(c, q.why, .5, top + P + .6, W - 1, Math.max(.4, y + h - top - P - .75), .44, '#4b4560', 500); } }
          else { const a = s.show ? .5 : 1; ZOG.quiz.write(c, q.ask, .5, y + .2, W - 1, (h - .5) * a, .78, '#2a2438'); if (s.show) { c.fillStyle = k === 0 ? '#1f7a45' : '#b3261e'; c.fillRect(W / 2 - 1, y + h * .52, 2, .07); ZOG.quiz.write(c, `${k === 0 ? 'Yes! ' : k < 0 ? 'Too late. ' : ''}${q.all.length === 2 ? `That's ${q.all[0].toLowerCase()}.` : k === 0 ? q.all[0] : q.faces ? k < 0 ? '' : `That one is ${q.all[k]}.` : `Answer: ${q.all[0]}`}`, .5, y + h * .55, W - 1, h * (q.why ? .17 : .36), .68, k === 0 ? '#1f7a45' : '#b3261e', 800); if (q.why) ZOG.quiz.write(c, q.why, .5, y + h * .72, W - 1, h * .26, .52, '#4b4560', 500); } }
        } else { /* the round is over: say how it went on the card, so it never stays empty */ const all = misses(s) === 0, m = L.endless ? `${right(s)} right` : `${right(s)} of ${p.q.length} right`; caption(c, flat(p, s) ? 'Out of hearts' : all ? 'All right. Wow!' : 'Round done!', W / 2, y + h * .3, 1, '#2a2438', null); ZOG.quiz.write(c, m, .5, y + h * .44, W - 1, h * .2, .78, flat(p, s) ? '#b3261e' : '#1f7a45', 800); ZOG.quiz.write(c, flat(p, s) ? 'Press Try again for a new start.' : 'Press Next round to keep going.', .5, y + h * .66, W - 1, h * .22, .5, '#5a5270', 600); }
        c.save(); c.translate(0, H - S); o.scene(c, W, S, { s, n: p.q.length, at: at(s), right: right(s), left: left(p, s), t: still ? 0 : t, got: s.show ? k : null, ago: still ? 9 : (t - t0) / 1000, endless: !!L.endless }); c.restore();
      });
      const look = () => {
        const s = G.s, over = end(p, s), q = over ? null : item(p, s), O = over ? [] : order(p, s), say = JSON.stringify([at(s), s.show, s.cut, on, G.won]); pad.hidden = !!G.won; if (say === seen) return; seen = say; if (!q) return; const two = q.all.length === 2; pad.firstChild.classList.toggle('two', two); pad.firstChild.classList.toggle('faces', !!q.faces);
        B.forEach((b, i) => { const k = O[i]; b.hidden = k === undefined; if (k === undefined) return; b.dataset.k = k; if (q.faces) { b.innerHTML = q.faces[k]; b.setAttribute('aria-label', 'Picture ' + (i + 1)); } else { b.textContent = q.all[k]; b.removeAttribute('aria-label'); } b.style.visibility = on ? '' : 'hidden'; b.disabled = !!s.show || !!(s.cut && s.cut.includes(k)); b.className = 'key' + (s.show ? k === 0 ? ' yes' : k === s.a[s.a.length - 1] ? ' no' : ' dim' : s.cut && s.cut.includes(k) ? ' dim' : ''); }); next.style.visibility = s.show || !on ? '' : 'hidden'; next.textContent = on ? 'Next' : s.a.length ? 'Go on' : 'Start';
      };
      const run = () => { cancelAnimationFrame(raf); was = now(); const step = () => { const t = now(); if (document.hidden || !G.alive()) { if (L.time && on && !G.s.show && !end(p, G.s)) { on = false; look(); } return; } if (L.time && on && !G.s.show && !end(p, G.s)) { used += Math.min(300, t - was); if (used > L.time * 1000) { was = t; return answer(-1); } } was = t; paint(); if (!G.won && (L.time && on && !G.s.show || !still)) raf = requestAnimationFrame(step); }; step(); };
      const answer = k => { if (G.won || G.s.show || !on || end(p, G.s) || G.s.cut && G.s.cut.includes(k)) return; t0 = now(); G.hint = null; G.commit(s => { s.a.push(k); s.show = 1; delete s.cut; }); if (L.endless && G.rec && !G.D && right(G.s) > (G.rec.peak || 0)) G.rec.peak = right(G.s); }, go = () => { if (G.won) return; if (!on) { on = true; was = now(); look(); return run(); } if (!G.s.show) return; used = 0; t0 = now(); G.commit(s => { delete s.show; }); };
      pad.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b === next) go(); else if (G.s.show) go(); else answer(+b.dataset.k); };
      return { w: W, h: H, draw() { if (G.s !== last && !G.s.a.length) { used = 0; on = !L.time; } last = G.s; look(); run(); }, tap() { if (G.s.show || !on) go(); }, spots: () => [], key(k) { if (k === 'Enter' || k === ' ') { go(); return true; } const i = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k.toLowerCase()); if (i < 0 || k.length > 1) return false; if (!on || end(p, G.s)) return true; const O = order(p, G.s); if (O[i] !== undefined) answer(O[i]); return true; } };
    }
  });
  ZOG.get(o.id).parts = { LV, order, item, left, right, end };
};
}
