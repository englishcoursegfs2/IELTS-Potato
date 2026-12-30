CREATE TABLE goals(student INTEGER PRIMARY KEY REFERENCES users ON DELETE CASCADE,level TEXT,estimate REAL,strongest TEXT,reason TEXT,duration INTEGER CHECK(duration BETWEEN 1 AND 730),start TEXT);
CREATE TABLE diagnostic_questions(id INTEGER PRIMARY KEY,skill TEXT,question TEXT,options TEXT,answer INTEGER,reason TEXT);
CREATE TABLE diagnostics(id INTEGER PRIMARY KEY,student INTEGER REFERENCES users ON DELETE CASCADE,result TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX diagnostic_owner ON diagnostics(student,id);
CREATE TABLE calendar(student INTEGER REFERENCES users ON DELETE CASCADE,day TEXT,lesson INTEGER REFERENCES lessons,action TEXT CHECK(action IN ('skip','move')),destination TEXT,PRIMARY KEY(student,day,lesson));
CREATE TABLE learning_log(id INTEGER PRIMARY KEY,student INTEGER REFERENCES users ON DELETE CASCADE,lesson INTEGER REFERENCES lessons,correct INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX log_owner ON learning_log(student,created);
INSERT INTO diagnostic_questions(skill,question,options,answer,reason) VALUES
('Reading','A survey included 120 cyclists. Statement: Most of them ride to work.','True|False|Not Given',2,'The number surveyed tells us nothing about their destinations.'),
('Listening','Transcript: “The old fee was £20. It rose by £5, but members pay only £18.” What does a member pay?','£18|£20|£25',0,'Only the final amount applies to members.'),
('Writing','Select the sentence with correct subject–verb agreement.','The number of applicants have risen.|The number of applicants has risen.|The number of applicants rise.',1,'The subject is the singular noun number.'),
('Speaking','Which reply best develops an answer to “What do you like about your town?”','Yes, absolutely.|My town is a town.|I enjoy the riverside paths because I can cycle away from traffic.',2,'The final answer names a feature and explains its appeal.'),
('Reading','“Although fewer residents drove, bus use remained stable. More people walked.” Which statement contradicts the passage?','Walking increased.|Bus use increased.|Driving declined.',1,'Stable bus use contradicts an increase.'),
('Listening','Transcript: “Meet inside the station, opposite the flower shop, not outside the main gate.” Where should you wait?','Inside the flower shop|Outside the gate|Inside the station',2,'The flower shop is a landmark, not the meeting place.'),
('Writing','A figure rose from 40% to 50%. Which description is accurate?','It rose by ten percentage points.|It doubled.|It rose by ten percent relative to its initial value.',0,'The difference is ten percentage points. Relative growth is 25%.'),
('Speaking','Which response qualifies a generalisation about online classes?','They always work for everybody.|They can suit commuters, provided they have reliable internet.|They are classes on the internet.',1,'The condition limits the claim to a specific context.');
PRAGMA user_version=7;