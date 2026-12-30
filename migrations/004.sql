CREATE TEMP TABLE added(id INTEGER);
INSERT INTO drills(skill,track,title,passage,published) VALUES('Reading','Academic','When a roof becomes a garden','A. In a trial at Eastbank College, two identical workshops received different roofs. Engineers covered one roof with a thin layer of soil and low plants. They left the other roof bare. Both buildings faced west and had the same opening hours.

B. On sunny afternoons the planted roof was cooler. At night, however, the difference almost disappeared. During a dry week, when the irrigation pump failed, the cooling effect was smaller. The team suspected that evaporation had played a role.

C. The researchers caution against applying these results to every building. They measured surface temperature, without recording electricity consumption. In their view, financial projections should wait until there is direct evidence of energy savings.',1);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Which heading fits paragraph B?','Choosing suitable plants|Changes in the cooling effect|The cost of water','Changes in the cooling effect','B compares afternoon, night and dry conditions.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Both workshops had the same orientation.','True|False|Not Given','True','A says both faced west.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Complete the note in one word. The irrigation ___ failed.','','pump','B identifies a pump failure during the dry week.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'The writers believe cost forecasts are already justified.','Yes|No|Not Given','No','C recommends waiting for energy data before forecasting costs.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'The writers prefer native plants.','Yes|No|Not Given','Not Given','The researchers express no preference about plant origin.');
INSERT INTO drills(skill,track,title,passage,published) VALUES('Reading','Academic','Tracing the history of a harbour','A. When archaeologist Nina Cole found fragments of pottery near the shore, she proposed that merchants once unloaded cargo there. The fragments came from several distant regions, a pattern often associated with trade.

B. Geologist Sam Lee examined sediment taken from the same site. A thick layer of river sand beneath the fragments suggested that a flood could have carried them downstream from a settlement inland.

C. Historian Jo Bell later found a dated map showing a warehouse beside the old river channel. Although the map supported Cole’s suggestion, the position of the channel had changed. The team decided to investigate the warehouse foundations before identifying the site as a port.',1);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Match the researcher to the evidence. Who studied sediment?','Nina Cole|Sam Lee|Jo Bell','Sam Lee','B names Lee as the geologist who examined sediment.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Who located a historical document?','Nina Cole|Sam Lee|Jo Bell','Jo Bell','C reports that Bell found the dated map.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Complete the summary in one word. A ___ may have moved the pottery.','','flood','B offers a natural explanation for the movement.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'The map provided support for the trade theory but …','the channel had shifted.|the paper was undated.|the settlement was underwater.','the channel had shifted.','C says the channel had changed position.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Which paragraph proposes further investigation?','A|B|C','C','C ends with plans to examine the foundations.');
INSERT INTO drills(skill,track,title,passage,published) VALUES('Reading','General Training','Weekend cycle hire','A. City bikes cost £8 per day and folding bikes cost £12. A helmet is included in both prices. Lights are available for an additional £2 per day. Locks are free on request.

B. Collect your bike at the kiosk beside the north gate. Follow the path east to the fountain, then turn south for the repair shed. The first aid tent is directly west of the fountain, halfway back to the kiosk.

C. Return bikes before 6 pm. For overnight hire, inform staff when collecting your bike. A refundable deposit of £25 is payable by card. We do not take cash deposits.',1);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Price table · Folding bike per day in pounds. Write a number.','','12','A gives £12 as the daily folding bike price.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Which item attracts an additional daily charge?','Helmet|Lights|Lock','Lights','Lights cost £2 extra each day.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'From the fountain, head south to the ___ (two words).','','repair shed','B describes the southbound path.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Cash deposits are accepted.','True|False|Not Given','False','C explicitly excludes cash deposits.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Customers can bring pets.','True|False|Not Given','Not Given','The notice does not mention animals.');
INSERT INTO drills(skill,track,title,passage,published) VALUES('Reading','General Training','Starting at Willow Market','A. On your first shift, take your offer letter to the information desk. A supervisor will give you a temporary badge. Permanent badges are issued after the safety workshop.

B. Staff working more than six hours receive a meal voucher. Collect it from the duty manager before the café closes at three. The voucher is valid only on the day of issue.

C. To exchange a shift, find a colleague with the same training and submit a written request at least two days in advance. The change takes effect only when both employees receive confirmation by email.',1);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Which section explains how to change your working hours?','A|B|C','C','C describes exchanging shifts.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Bring your ___ on day one. Write two words.','','offer letter','A requests an offer letter.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'A shift of exactly six hours qualifies for a voucher under the stated rule.','True|False|Not Given','False','More than six excludes exactly six.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Who distributes meal vouchers? Use two words.','','duty manager','B directs staff to the duty manager.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'A shift swap is confirmed when …','a colleague agrees.|both staff receive email confirmation.|a request is submitted.','both staff receive email confirmation.','C requires both people to receive confirmation.');
INSERT INTO drills(skill,track,title,passage,published) VALUES('Listening','Part 1','A place on the pottery course','Sam: Can I book the evening pottery course for Tuesday?
Pat: Tuesday is full. We have space on Friday at seven.
Sam: Friday works for me. Do I need any equipment?
Pat: We supply the clay, but please bring an apron. The fee is eighteen pounds.',0);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Course day','','Friday','Tuesday is full.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Start time','Six|Seven|Eight','Seven','Pat offers seven.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Bring an ___','','apron','The centre supplies clay.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Fee in pounds','','18|eighteen','The fee is eighteen pounds.');
INSERT INTO drills(skill,track,title,passage,published) VALUES('Listening','Part 3','Planning a group project','Alex: Should we interview hotel owners for our transport project?
Kim: Our tutor suggested asking commuters instead. We could start outside the station on Monday.
Alex: Good idea, but the station is closed on Monday. Shall we try Tuesday?
Kim: Yes. I will prepare the questions. Could you make a chart of our results?
Alex: Of course.',0);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Interview group','','commuters','Kim reports the suggestion.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Day','Monday|Tuesday','Tuesday','Monday is ruled out.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Who will prepare questions?','Alex|Kim','Kim','Kim volunteers.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Alex will make a ___','','chart','Alex accepts the request.');
INSERT INTO drills(skill,track,title,passage,published) VALUES('Listening','Part 4','Studying neighbourhood sounds','Our pilot study examined the way people describe a busy street. We gave each participant a paper diary and asked them to record the most noticeable sound every hour. We expected traffic to dominate. Instead, many participants mentioned music from shops. In the second week, we introduced microphones to compare personal impressions with recorded sound levels.',0);
DELETE FROM added;
INSERT INTO added VALUES(last_insert_rowid());
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Each participant received a paper ___','','diary','A diary was provided.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'How often did participants make entries?','Every hour|Daily|Weekly','Every hour','The instruction was every hour.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'Which sound surprised the researchers?','Traffic|Music|Birdsong','Music','Music was unexpected.');
INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES((SELECT id FROM added),'In week two the team added ___','','microphones','The final sentence describes the addition.');
DROP TABLE added;
PRAGMA user_version=4;