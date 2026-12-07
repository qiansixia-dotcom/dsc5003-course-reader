## 1
DSC5003：关系模型。
## 2
概览：关系模型；用 SQL 创建关系。
## 3
关系模型。参考 RG 第 3 章、GUW 第 2 章。
## 4
关系数据库：定义
关系数据库是一组关系。关系＝实例＋模式。
实例：由行、列组成的表。行数＝基数；字段数＝度数或元数。
模式：规定关系名称及各列的名称和类型。例如 Students(sid: string, name: string, login: string, age: integer, gpa: real)，分别为学号、姓名、登录名、整数年龄、实数 GPA。
可以把关系看成一组行或元组（各行互不相同）。
## 5
Students 关系的实例示例
基数＝3，度数＝5，各行互不相同。关系实例中的所有列也必须互不相同吗？
表头：sid 学号、name 姓名、login 登录名、age 年龄、gpa 平均绩点。三行记录中的姓名、登录名和数值按原表保留。
## 6
快速提问
基数为 22 的关系实例中，有多少个不同元组？
## 7
SQL。
## 8
SQL 查询语言
IBM 在 20 世纪 70 年代的 System R 项目中开发。由于众多厂商使用，需要统一标准。
标准：SQL-86；SQL-89（小修订）；SQL-92（大修订）；SQL-99（重要扩展）；……SQL-2011。
## 9
SQL 查询语言：预览
查找所有 18 岁学生，可写：SELECT * FROM Students S WHERE S.age=18。
如果只要姓名与登录名，将首行改为 SELECT S.name, S.login。
结果表的 sid/name/login/age/gpa 分别表示学号／姓名／登录名／年龄／平均绩点；原表中的记录值保持原样。
## 10
练习
1. 修改查询，使结果只包含 login 列。
2. 若给原查询增加 WHERE S.gpa >= 3.3 条件，答案包含哪些元组？
3. 若增加的是 WHERE S.gpa > Jones 呢？
原查询查找年龄为 18 的学生；SQL 标识符、条件和原表数值保持原样。原文说“增加 WHERE 子句”，具体如何组合条件须按题意判断，不在译文中替题目作答。
## 11
查询多个关系
以下查询计算什么？
SELECT S.name, E.cid FROM Students S, Enrolled E WHERE S.sid=E.sid AND E.grade=“A”。
给定图中的 Enrolled 实例，得到结果：Smith，Topology112。
Students＝学生，Enrolled＝选课；sid＝学号，cid＝课程编号，grade＝成绩，name＝姓名，login＝登录名，age＝年龄，gpa＝平均绩点。表内字面值按原表保留。
## 12
用 SQL 创建表。
## 13
创建表
创建 Students 关系：指定表名和字段名，并指定每个字段的类型（域）。
Enrolled 表保存学生选修课程的信息。
代码定义：Students 的 sid、name、login 为字符型，age 为整数，gpa 为实数；Enrolled 的 sid、cid、grade 为字符型。完整 SQL 及长度 CHAR(20)、CHAR(10)、CHAR(2) 保留在英文原文中。
## 14
SQL 数据类型。（本页文字层只提取到标题；图内内容尚不能据此认定已翻译。）
## 15
增加和删除元组
可以用 INSERT 插入单个元组：向 Students 的 sid、name、login、age、gpa 字段插入 (53688, ‘Smith’, ‘smith@ee’, 18, 3.2)。
可以用 DELETE 删除所有满足条件的元组，例如 name＝‘Smith’。
DELETE FROM Students 删除全部记录。完整原 SQL 保留不改。
## 16
删除和更改关系
DROP TABLE Students：删除 Students 关系，不仅删除记录，也删除模式信息。
ALTER TABLE Students ADD year INTEGER：增加 year 整数列。
ALTER TABLE Students Drop year：删除 year 列。
## 17
修改记录
注意：WHERE 条件先于 SET 赋值求值。一条 UPDATE 语句可能影响多条记录。
示例 UPDATE Customer SET age = 37 WHERE sin = '111'：把 sin 为 '111' 的顾客记录的年龄设为 37。
## 18
在 SQL 中指定约束。
## 19
完整性约束（IC）
完整性约束限制数据库可以存储的数据，以阻止非法数据进入，例如两个人具有相同 SIN，或者年龄为负数。
定义数据库模式时，还应指定相关完整性约束。DBMS 检查每次更新，确保不违反任何完整性约束。
满足全部已指定 IC 的关系实例称为合法实例。
## 20
完整性约束的类型
域约束：创建表时，通过选择数据类型指定，例如 age INTEGER。
键约束：指定主键及其他候选键；多对一或一对多。
外键约束：引用其他表的主键。
一般约束。
## 21
主键约束
一组字段是关系的候选键，当且仅当：1. 任意两个不同元组不能在所有键字段上取值相同；2. 该组字段的任何真子集都不能满足这一唯一性要求。
若第 2 条不成立？它是超键。关系有多个键时，选其中一个作主键。
例如 sid 是 Students 的键（name 呢？）；{sid,gpa} 是超键。
## 22
SQL 中的主键和候选键
可以有多个候选键（使用 UNIQUE 指定），其中一个被选为主键。
左侧定义 PRIMARY KEY(sid,cid)：“给定学生和课程，只有一个成绩”。
右侧定义 PRIMARY KEY(sid)、UNIQUE(cid,grade)：“学生只能修一门课程，且该课程只有一个成绩；此外，同一课程中没有两个学生得到同样成绩”。
UNIQUE 约束起什么作用？这样设计好吗？两段 CREATE TABLE 代码保留原文，包括原课件中的标点。
## 23
练习
假设可以用 SIN 或 MSP 号码唯一识别患者。选 SIN 为主键。
## 24
练习
假设可以用 SIN 或 MSP 号码唯一识别患者，选 SIN 为主键。
CREATE TABLE Patient 定义 sin CHAR(11)、msp CHAR(15)、fName CHAR(20)、lName CHAR(20)、age INTEGER，并用 UNIQUE(msp) 和 PRIMARY KEY(sin) 指定唯一性与主键。患者的名字、姓氏、年龄分别是 fName、lName、age。
## 25
练习（续）
1. 假设本实例合法，举出一个能确定不是候选键的属性（或属性集）。
2. 能否举出某属性（或属性集），确定它是候选键？
3. 每个关系模式都一定有某个候选键吗？
原表有三位学生；列为学号、姓名、登录名、年龄和 GPA，原有姓名与记录数值保留。
## 26
外键与参照完整性
外键：某关系中用来引用另一关系某个元组的一组字段，必须对应另一关系的主键，类似指针。
例如 Enrolled(sid: string,cid: string,grade: string) 的 sid 是引用 Students 的外键。
若执行全部外键约束，就实现参照完整性，即不存在悬空引用。
## 27
SQL 中的外键
只允许已列入 Students 关系的学生选课。
Enrolled 表的主键为 (sid,cid)，FOREIGN KEY(sid) REFERENCES Students 使选课记录中的学号引用学生表。两表的原记录按原文保留。
## 28
执行参照完整性
Enrolled 中的 sid 是引用 Students 的外键。
1. 插入一个学号不存在的 Enrolled 元组时，应怎么办？
2. 删除 Students 中的某元组（如 sid＝53666）时，应怎么办？
A. 删除所有引用 53666 的选课元组。
B. 不允许删除学生 53666。
C. 将引用 53666 的选课元组中的 sid 改为默认学号。
D. 将相关 sid 设为特殊值 NULL，表示“不知道”或“不适用”。
## 29
外键：在引用表中插入
向 Account 插入 {409,0,CHQ,555} 会违反 sin 的外键约束，因为 Customer 中没有 sin＝555。
表头：sin 号码，fname 名字，lname 姓氏，age 年龄，salary 薪资；accnum 账户号，balance 余额，type 类型。账户和客户数值原样保留。
## 30
外键：在引用表中插入
向 Account 插入 {409,0,CHQ,555} 会违反 sin 的外键约束，因为 Customer 中没有 sin＝555。
该插入被拒绝；执行前须先向 Customer 插入 sin＝555 的顾客。
表头：sin 号码，fname 名字，lname 姓氏，age 年龄，salary 薪资，accnum 账户号，balance 余额，type 类型。原表值不变。
## 31
外键：更新引用表
把图中这条记录的 sin 改为 555，也会违反外键约束，导致事务被拒绝。
两表的列为顾客号码／名字／姓氏／年龄／薪资，以及账户号／余额／类型／顾客号码；原值与所指记录以左侧原页为准。
## 32
外键：删除被引用表中的记录
删除图示记录将违反外键约束，因为 Account 表中存在具有该 sin 的记录。
两表列为顾客号码／名字／姓氏／年龄／薪资，以及账户号／余额／类型／顾客号码。原表记录及箭头指向以左侧原页为准。
## 33
外键：更新被引用表
若将图示记录的 sin 更新为 666，会违反外键约束，因为 Account 表中仍有使用原 sin 的记录。
两表列为顾客号码／名字／姓氏／年龄／薪资，以及账户号／余额／类型／顾客号码；原记录及图示指向保留。
## 34
SQL 中的参照完整性
SQL/92 与 SQL:1999 对删除和更新均支持四种处理：默认 NO ACTION（拒绝删除／更新）；CASCADE（同时删除引用被删元组的全部元组）；SET NULL／SET DEFAULT（设置引用元组的外键值）。
示例 Enrolled 的主键为 (sid,cid)，sid 外键引用 Students；ON DELETE CASCADE，ON UPDATE SET DEFAULT。完整语句保留原文。
## 35
一般约束
数据库可能还需要主键、外键和域约束以外的限制：把域值限制为某个子集，例如年龄必须大于 0 且小于 150；或者涉及多个属性的其他约束。
SQL 支持两类一般约束：针对单个表的表约束；可涉及多个表、在其中任一表修改时检查的断言。课程后续介绍。
## 36
将 ER 图转换为 SQL。
## 37
解决问题的步骤
理解业务规则／需求；画 ER 图；画关系模型；编写 SQL 并创建数据库。
## 38
逻辑数据库设计：从 ER 到关系模型
实体集转为表。示例 Employees＝员工，name 为姓名字符列，lot 为停车位整数列，ssn 为主键。原页 CREATE TABLE 片段和 ssn、lot 图标签保留；文字层中定义不完整，不能据此声称是可直接执行的完整 SQL。
## 39
回顾：Works_In 联系
练习：1. 为 Departments 实体集编写建表语句。2. 为 Works_In 联系编写建表语句，暂不考虑参与约束。
图中 Employees＝员工，Departments＝部门，Manages＝管理，Works_In＝任职于；since＝起始时间，name／ssn／lot＝姓名／社会保障号／停车位编号，dname／did／budget＝部门名／编号／预算。
## 40
联系集转为表
将联系集转换为关系时，关系属性必须包含：每个参与实体集的键（作为外键）；这组属性构成关系的键（超键？）；所有描述性属性。
示例 Works_In：ssn、did、since；主键 (ssn,did)；ssn 引用 Employees，did 引用 Departments。SQL 代码保留原文。
## 41
联系集转为表（续）
Employee＝员工；manages＝管理；manager＝主管；subordinate＝下属；sin＝社会保险号码，salary＝薪资，fname／lname＝名字／姓氏。
Manages 表的 manSIN、subSIN 均作为外键引用 Employee，联合主键为 (manSIN,subSIN)。原 SQL 标识符及类型保持不改。
## 42
键约束
根据 Manages 的键约束，每个部门至多一位经理。如何转换为关系模型？
图中 Employees＝员工，Departments＝部门，Manages＝管理，since＝起始时间，属性为姓名、社会保障号、停车位编号、部门名、部门编号、预算；基数图例为多对多、一对一、一对多、多对一。
## 43
转换带键约束的 ER 图
把联系映射为表：注意现在 did 是键！Employees 与 Departments 各自独立建表。
由于每个部门有唯一经理，也可以把 Manages 与 Departments 合并。
第一段代码：Manages(ssn,did,since)，主键 did，两个外键分别引用员工与部门。
第二段代码：Dept_Mgr(did,dname,budget,ssn,since)，主键 did，ssn 外键引用 Employees。完整类型与代码保持原文。
## 44
参与约束
每个部门必须有某位员工；每位员工必须在某个部门工作。能表达这些约束吗？
原代码 Works_In 用 (ssn,did) 作主键，并分别以外键引用 Employees 和 Departments。图中 since 是任职起始日期，其他属性为姓名、社会保障号、停车位编号、部门名、编号和预算。
## 45
参与约束＋键约束
每个部门必须有一位经理。能表达这一约束吗？
图中 Employees＝员工，Departments＝部门，Manages＝管理，Works_In＝任职于，since＝起始日期；其余为姓名、社会保障号、停车位编号、部门名、编号、预算。
## 46
SQL 中的参与约束
可以表达二元联系中涉及某一实体集的参与约束；但使用目前学过的工具，其他情况难以表达。
示例 Dept_Mgr 的 did 是主键；ssn CHAR(11) NOT NULL，外键引用 Employees，ON DELETE NO ACTION。部门记录必须填入非空的经理标识。
## 47
更多联系集
图中 Employee＝员工，Branch＝分行，Duration＝时间段，worksIn＝任职于；brID＝分行编号，budget＝预算，salary＝薪资，sin＝社会保险号码，fname／lname＝名字／姓氏，brname＝分行名，from／to＝开始／结束时间。
## 48
更多联系集
WorksIn 表包含 sin、brID、from、to；sin 和 brID 分别引用 Employee、Branch；联合主键为 (sin,brID,from,to)。
注意：Duration 不需要单独建表，因为那样会冗余。图中标签同第 47 页，完整 SQL 类型与标点保留原文。
## 49
更多联系集
建立 Employee 表。
Account 表用外键 sin 引用 Customer，并表示 Owns 联系；sin 应设为 NOT NULL。
Customer 表用外键 empSIN 表示 PersonalBanker 联系。
图中 Customer＝顾客，Account＝账户，Employee＝员工，owns＝拥有，personal banker＝专属银行顾问；accNum／type／balance＝账户号／类型／余额，birthdate／income＝生日／收入，sin／fName／lName＝号码／名字／姓氏，name／salary＝姓名／薪资。
## 50
回顾：弱实体
只有结合另一个拥有者实体的主键，才能唯一识别弱实体。拥有者与弱实体必须参与一对多联系（一位拥有者，多个弱实体）。弱实体集必须完全参与该标识联系。
图中 Employees＝员工，Dependents＝受抚养人，Policy＝保障联系；姓名、年龄、受抚养人姓名、社会保障号、费用、停车位编号分别为 name、age、pname、ssn、cost、lot。
## 51
转换弱实体集
弱实体集与标识联系集转换成一张表。删除拥有者时，也必须删除其拥有的所有弱实体。什么保证拥有者存在？
示例 Dep_Policy(pname,age,cost,owner)，主键 (pname,owner)，owner 外键引用 Employees(ssn)，ON DELETE CASCADE。完整代码保留。
## 52
回顾：ISA 继承层次
重叠约束：Joe 可以同时是计时员工 Hourly_Emps 和合同员工 Contract_Emps 吗？允许／不允许。
覆盖约束：每位 Employees 员工也必须属于上述两个子类之一吗？是／否。
图中 hourly_wages＝时薪，hours_worked＝工时，contractid＝合同编号；共同属性为姓名、社会保障号和停车位编号。
## 53
将 ISA 层次转换为关系
三张表：Employees、Hourly_Emps、Contract_Emps。每位员工都记录在 Employees 中；计时员工额外信息存于 Hourly_Emps(hourly_wages,hours_worked,ssn)。
两张表：仅 Hourly_Emps 与 Contract_Emps。Hourly_Emps 包含 ssn、name、lot、hourly_wages、hours_worked。每位员工必须属于两个子类之一。
一张表：Employees。包含 ssn、name、lot、hourly_wages、hours_worked、contractid；需要空值。
## 54
回顾：二元与三元联系
若每份保单只归一位员工持有，而且每个……承保保单，第一张图不准确。（课件原句不完整，译文不擅自补齐。）第二张图有哪些额外约束？标注：更好的设计。
Employees＝员工，Dependents＝受抚养人，Policies＝保单，Covers＝承保，Beneficiary＝受益，Purchaser＝购买；name／ssn／lot＝姓名／社会保障号／停车位编号，pname／age＝受抚养人姓名／年龄，policyid／cost＝保单编号／费用。
## 55
二元与三元联系的 SQL
Policies 表包含 policyid（保单编号）、cost（费用）、ssn（员工社会保障号，NOT NULL）；主键为 policyid，ssn 外键引用 Employees，删除时级联。
Dependents 表包含 pname（姓名）、age（年龄）、policyid（保单编号）；主键为 (pname,policyid)，policyid 外键引用 Policies，删除时级联。
SQL 按原文保留；原文主键之后的句点及逗号位置不作静默修复。
## 56
聚合
聚合实体由定义聚合中联系集的那张表表示。
聚合实体与另一个实体之间的联系具有以下属性：参与实体集的主键；定义聚合实体的联系集的主键；本联系自身的描述性属性（如有）。
确定主键及省略表的常规规则仍适用。
## 57
聚合示例
本例中，每个“部门、项目”组合由一位员工监督。
Department＝部门，Project＝项目，Employee＝员工，sponsors＝资助，monitors＝监督。
## 58
聚合示例
本例中，每个“部门、项目”组合由一位员工监督。
为实体集 Project（项目）、Department（部门）、Employee（员工）建表；也为联系集 sponsors（资助）与 monitors（监督）建表。
## 59
聚合：特殊情形
即使没有基数约束，也有一种情况不需要为聚合实体单独建表：聚合实体完全参与它的联系，且聚合实体没有任何描述性属性。
将聚合实体的属性放入表示该实体所参与联系的表。
## 60
聚合示例
图中 Department＝部门，Project＝项目，Employee＝员工；sponsors＝资助，monitors＝监督。具体连线及约束以左侧原图为准。
## 61
聚合示例
为实体集 Project、Department、Employee 建表。
若 sponsors 没有描述性属性，则建立 monitors 表，包含 Employee、Project、Department 的主键。
每个“项目、部门”组合必须由一位员工监督，因此每个这样的组合都必须出现在 monitors 中。
图中 sponsors＝资助，monitors＝监督。
## 62
小结：从 ER 到 SQL
基本转换：每个实体集变为一张表。每个联系变为一张表，包含参与实体的主键，同时作为引用这些实体的外键。
ER 中的键约束允许合并实体表与联系表，例如 Dept_Mgr。使用 NOT NULL 强制参与。
## 63
视图。
## 64
视图简介
视图不在数据库中显式存储，而是需要时由视图定义生成——至少概念如此，实践不一定如此。
定义后，可以像引用表一样引用视图。
用途：方便，用户无须引用多张表就能取得所需数据；安全，用户只能访问适当数据；独立性，视图帮助屏蔽概念模式的变化。
## 65
视图
视图也是一种关系，但存储的是定义，而非一组元组。
示例 CREATE VIEW YoungActiveStudents(name,grade)：将 Students S 和 Enrolled E 按 S.sid＝E.sid 连接，筛选 S.age<21，选出姓名与成绩。
可用 DROP VIEW 删除视图。SQL 代码完整保留在原文。
## 66
练习 3.19
考虑模式：Emp(eid: integer,ename: string,age: integer,salary: real)，即员工编号、姓名、年龄、工资；Works(eid: integer,did: integer,pct_time: integer)，即员工编号、部门编号、工作时间百分比；Dept(did: integer,budget: real,managerid: integer)，即部门编号、预算、经理编号。
视图 SeniorEmp(sname,sage,salary) 从 Emp 中选出年龄大于 50 的员工的姓名、年龄、工资。原 SQL 定义保持不变。
## 67
练习（续）
系统如何处理以下查询？
SELECT S.sname FROM SeniorEmp S WHERE S.salary > 100,000。
即：从 SeniorEmp 视图中选择工资大于 100,000 的员工姓名。数字写法照课件原文保留，不将其冒充已经验证可执行的 SQL。
