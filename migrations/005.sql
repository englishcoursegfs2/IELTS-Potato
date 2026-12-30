CREATE TABLE prompts(id INTEGER PRIMARY KEY,skill TEXT NOT NULL,track TEXT NOT NULL,part INTEGER,title TEXT,task TEXT,seconds INTEGER,minimum INTEGER DEFAULT 0,tip TEXT,visual TEXT);
INSERT INTO prompts(skill,track,part,title,task,seconds,minimum,tip,visual) VALUES
('Writing','Academic',1,'Commuting to campus','The table shows the percentage of students using each main form of transport to reach a college in two years. Summarise the information by selecting and reporting the main features and make comparisons where relevant.',1200,150,'Start with the main change across both years. Distinguish percentage points from percentage increases.','Mode|2015|2025
Bus|35%|40%
Car|45%|25%
Bicycle|12%|22%
Walking|8%|13%'),
('Writing','General Training',1,'A change of timetable','Your evening course has moved to a different night. Write to the course coordinator. Explain why you enrolled, describe how the change affects you and suggest a practical solution. Begin Dear Sir or Madam,',1200,150,'Use a formal tone. Give each request a reason.',NULL),
('Writing','Both',2,'Learning beyond school','Some people believe that employers should give workers paid time to learn new skills. Others argue that employees should study in their own time. Discuss both views and give your opinion. Support your ideas with reasons and examples.',2400,250,'Explain who benefits from the training. Link your example to the claim it supports.',NULL),
('Writing','Both',2,'A greener neighbourhood','Some cities are turning car parks into public gardens. Do the advantages of this approach outweigh the disadvantages? Give reasons and examples to support your answer.',2400,250,'Use the same criteria to weigh both sides, such as access and long-term costs.',NULL),
('Speaking','Both',1,'Your mornings','What is the first thing you usually do in the morning? How does your routine change at weekends?',60,0,'Give a specific example and explain one difference.',NULL),
('Speaking','Both',2,'A skill someone taught you','Describe a useful skill you learned from another person. Say who taught you, where you practised, what you found difficult, and explain how you use the skill today.',120,0,'Use the preparation minute to jot down keywords in time order.',NULL),
('Speaking','Both',3,'Sharing expertise','Why might some practical skills be difficult to teach online? How could schools help learners overcome those difficulties?',120,0,'Compare two learning environments and consider an exception.',NULL),
('Speaking','Both',2,'A memorable journey','Describe a journey that did not go as planned. Say where you were going, who was with you, what changed and explain what you learned from the experience.',120,0,'Use a turning point to connect events with your reflection.',NULL),
('Writing','General Training',1,'A friend visiting','A friend will visit your town next month. Write a letter explaining where you will meet, suggesting an activity and advising what to pack.',1200,150,'Use a friendly greeting and include a personal detail.',NULL),
('Writing','Academic',1,'Monthly book loans','The chart shows the number of books borrowed from a community library over six months. Summarise the main features and compare figures where appropriate.',1200,150,'Identify the peak and the overall direction before describing individual months.','Month|Loans
January|320
February|410
March|380
April|490
May|560
June|520');
CREATE TABLE response_drafts(student INTEGER REFERENCES users ON DELETE CASCADE,prompt INTEGER REFERENCES prompts,body TEXT,version INTEGER,updated TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(student,prompt));
CREATE TABLE submissions(id INTEGER PRIMARY KEY,student INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,prompt INTEGER NOT NULL REFERENCES prompts,body TEXT NOT NULL,audio BLOB,status TEXT DEFAULT 'Pending' CHECK(status IN ('Pending','Returned','Revise')),created TEXT DEFAULT CURRENT_TIMESTAMP,request TEXT NOT NULL,UNIQUE(student,request));
CREATE INDEX by_student ON submissions(student,id);
CREATE TABLE feedback(submission INTEGER PRIMARY KEY REFERENCES submissions ON DELETE CASCADE,reviewer INTEGER REFERENCES users ON DELETE SET NULL,comments TEXT,ratings TEXT,updated TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE ai_reviews(submission INTEGER PRIMARY KEY REFERENCES submissions ON DELETE CASCADE,result TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE ai_usage(id INTEGER PRIMARY KEY,student INTEGER REFERENCES users ON DELETE CASCADE,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX daily_usage ON ai_usage(student,created);
PRAGMA user_version=5;