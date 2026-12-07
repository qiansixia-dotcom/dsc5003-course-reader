## 1
DSC5003：结构化查询语言。参考 RG 第 5 章，GUW 第 6.1–6.4 节。
## 2
简介
SQL 是关系数据库系统的标准查询语言。像关系代数一样，原文说 SQL 接受一个或两个输入表、返回一个输出表。任何关系代数查询都可写成 SQL；SQL 还支持超出基本关系代数表达能力的功能，例如排序与聚合。
## 3
简单查询。
## 4
SQL 基本语法
SELECT [DISTINCT] target-list FROM relation-list WHERE qualification。
relation-list：关系名列表，每个名称后可带范围变量；target-list：这些关系的属性列表；qualification：属性与常量或属性间的 <、>、＝、≤、≥、≠ 比较，以 AND、OR、NOT 组合。
DISTINCT 可选，表示答案不含重复行；默认不去重。
## 5
概念求值
SQL 的概念语义：计算 FROM 关系列表的笛卡尔积；丢弃不满足条件的元组；删除不在目标列表的属性；若指定 DISTINCT，去除重复行。
这通常是最不高效的执行方式！优化器会找更有效率但答案相同的策略。
## 6
概念求值示例
SELECT S.sname FROM Sailors S,Reserves R WHERE S.sid=R.sid AND R.bid=103：按水手编号连接水手与预订，查找预订过 103 号船的水手姓名。原语句保留。
## 7
范围（元组）变量说明
只有同一关系在 FROM 出现两次时，别名才真正不可缺少。前例也可写成带 S、R 别名但直接写 bid=103，或不设别名、用 Sailors.sid=Reserves.sid；两种原查询完整保留。
## 8
元组变量
元组／范围变量让查询用别名引用表，在 FROM 的表名后声明。
两表有同名列时需要明确引用；列名无歧义则不必使用变量。完整表名本身是隐式元组变量，例如 SELECT Customer.fname。
## 9
为何用元组变量？
区分不同表的同名列；提高可读性；少打字（C.age 比 Customer.age 短）；方便复用查询；同一表在 FROM 出现两次。
## 10
必须使用范围变量的情形
查找收入高于 Rupert Giles 的顾客姓名与 SIN：将各顾客收入与 Rupert 的收入比较，Customer 需引用两次，别名为 C、RG。
隐式表名 Customer 不能区分两次引用。若有两位顾客都叫 Rupert Giles，会返回什么？原查询 C.osin、姓名和条件保持。
## 11
π–σ–× 查询
SELECT 对应投影 πsname；FROM 对应 Sailors×Reserves；WHERE 对应选择 sid 相等且 bid=103。
完整表达式为 πsname(σSailors.sid=Reserves.sid AND Reserves.bid=103(Sailors×Reserves))。按 FROM、WHERE、SELECT 的顺序构思 SQL 往往有帮助。原页别名细节保持。
## 12
找至少预订过一艘船的水手
原查询按 S.sid=R.sid 连接 Sailors、Reserves 并 SELECT S.sid。加 DISTINCT 会有区别吗？
## 13
SELECT 中的表达式
SELECT 与条件均可包含算术运算。SELECT 可对数值数据运算；WHERE 的布尔比较操作数也可含算术。
结果列可用 AS 命名或重命名。
## 14
用 AS 重命名
返回每张发票的顾客编号及原始价格估计，假设销售税率 12%。
SELECT InvoiceId,CustomerId AS cid,Total/1.12 AS original_cost FROM invoices。结果列名为 InvoiceId、cid、original_cost。
## 15
表达式与字符串
原查询选发票号、顾客编号、账单城市及去税金额，并用 BillingCity LIKE 'D_%n' 筛选。
LIKE 用于字符串匹配，_ 表示任意一个字符，% 表示零个或多个任意字符。原文另提 Oracle 字符串大小写敏感性，具体规则未在本页完整说明。
## 16
模式匹配
SQL 的 LIKE 支持 %（零个或多个任意字符）、_（恰好一个任意字符）。LIKE 在不同实现中有所差异，例如 'Buffy' LIKE 'Buffy ' 的尾随空格问题。
## 17
像这样匹配
返回姓氏类似 Smith 的顾客号码、名字与姓氏。原条件 lname LIKE 'Sm_t%'。
可匹配 Smit、Smith、Smythe、Smittee、Smut，但不匹配 Smeath、Smart、Smt。代码及姓名原样保留。
## 18
日期与时间
SQL 标准支持日期运算，日期属性为 DATE，字面格式 'yyyy-mm-dd'，例如 '1066-10-14'；日期可比较。
还支持 TIME 与 TIMESTAMP，后者合并日期和时间。具体支持的格式依实现而异。
## 19
NULL 值
数据未知，或某行某属性不存在数据时，可含 NULL。
IS NULL、IS NOT NULL 检查是否为空。其他与 NULL 的比较得到 UNKNOWN，即便两个 NULL 相比较也如此。
例外：判断重复行时，若各对应属性相等或都为空，可视作重复。涉及 NULL 的算术返回 NULL。
## 20
NULL 运算
23<NULL → UNKNOWN；NULL>=47 → UNKNOWN；NULL=NULL → UNKNOWN；NULL IS NULL → TRUE；23+NULL−3 → NULL；NULL*0 → NULL。
所以别用“=NULL”找空值！
## 21
UNKNOWN 的求值
真 OR 未知＝真；假 OR 未知＝未知；未知 OR 未知＝未知；真 AND 未知＝未知；假 AND 未知＝假；未知 AND 未知＝未知；NOT 未知＝未知。
WHERE 若求值为 UNKNOWN，在筛选时按不满足条件处理。
## 22
更多 NULL 问题
假设 Customer 有 2,753 行。筛 age<=45 OR age>45，返回多少行？看似应有全部顾客，但年龄不知道、即 NULL 时会怎样？原查询返回号码、名字、姓氏。
## 23
更多 NULL 问题
同一查询：NULL<=45 和 NULL>45 都是 UNKNOWN，UNKNOWN OR UNKNOWN 仍是 UNKNOWN，因此不保留这些行。即使原表有 2,753 人，也不保证全部返回。
## 24
输出排序
可按任意多个属性升序或降序排序。例按姓氏、名字字母序返回姓名和收入：ORDER BY lname,fname。
默认升序，列名后可用 ASC、DESC 指定顺序。完整查询保留。
## 25
集合运算与连接。
## 26
集合运算
SQL 支持 UNION（并）、INTERSECT（交）、EXCEPT（差），必须用于并相容的表。标准支持不等于所有实现相同：有些不实现 EXCEPT，有些称 MINUS。
## 27
找预订过红船或绿船的水手编号
方案一：连接水手、船、预订，在同一行筛 red OR green；方案二：分别查红船、绿船水手，再 UNION。
将第一版 OR 换成 AND 得到什么？将 UNION 换成 EXCEPT 又怎样？完整两段代码及条件原样保留。
## 28
找既预订红船又预订绿船的水手编号
方案一：船和预订各引用两次，分别筛红、绿并关联同一水手；方案二：分别求红船、绿船水手编号后 INTERSECT。两段查询保留原文，不将“同一艘同时两色”和“预订过两种船”混同。
## 29
在 Robson 没账户
目标：在 Lonsdale 有账户，但在 Robson 没账户的顾客号码。
原查询只筛同一账户 brname='Lonsdale' AND brname<>'Robson'。实际返回在 Lonsdale 有账户的人（Lonsdale 本来就不是 Robson），没有排除他们另有 Robson 账户。
## 30
再次尝试排除 Robson
仍想查 Lonsdale 有、Robson 无账户的顾客，这次要做对！
原查询将 Owns、Account 各引用两次，筛一账户为 Lonsdale、另一账户不是 Robson。
实际结果：在 Lonsdale 有账户且拥有任意非 Robson 账户的顾客号码。原代码完整保留，这仍不是所需的全局排除。
## 31
用 EXCEPT 排除 Robson
先查在 Lonsdale 有账户的顾客号码，再 EXCEPT 在 Robson 有账户的顾客号码。原 SQL 的 O1／A1、O2／A2 及连接条件保留。
## 32
集合运算与重复行
UNION、INTERSECT、EXCEPT 默认去重，区别于一般 SQL 操作。ALL 可保留重复。
若上查询有某行 m 份，下查询有 n 份：UNION ALL 返回 m+n；原页 INTERSECT 写 min(m,n)？EXCEPT 写 m−n？并加问号。通常不建议随意指定 ALL。
## 33
不带 ALL 的 EXCEPT
顾客姓名集合减员工姓名集合。默认去重；图中结果只保留 Arnold Alliteration。fname／lname＝名字／姓氏，原两表记录保留。
## 34
EXCEPT ALL
顾客姓名多重集减员工姓名多重集。图中结果为 Arnold Alliteration，以及两份 Bob Boyd。fname／lname＝名字／姓氏，原 SQL 保留。
## 35
练习 5.2
模式：Suppliers(sid,sname,address)＝供应商编号、名称、地址；Parts(pid,pname,color)＝零件编号、名称、颜色；Catalog(sid,pid,cost)＝供应商对零件的报价。编号为整数，名称、地址、颜色为字符串，报价为实数。
写 SQL：1. 有供应商供应的零件名称。2. 供应红色或绿色零件的供应商编号。3. 既供应红色又供应绿色零件的供应商编号。
## 36
练习答案代码
1. 连接 Parts、Suppliers、Catalog，取不同零件名称。
2. Parts 与 Catalog 连接，颜色为 red 或 green，取不同供应商编号。
3. 分别求供应 red、green 的供应商编号后 INTERSECT。
三段原 SQL 完整保留，原页分栏造成的换行不用于重排或改写语法。
## 37
连接
可用 FROM 和 WHERE 表达：对 FROM 所列表的笛卡尔积，保留满足 WHERE 条件的子集。示例按 Sailors.sid=Reserves.sid 连接并取全部列。
## 38
SQL 中的连接
连接很常见，因此 SQL 提供 JOIN 简写：Sailors JOIN Reserves ON Sailors.sid=Reserves.sid。
NATURAL JOIN 在输入表所有共有属性上等值连接，例如 Sailors NATURAL JOIN Reserves。原查询保留。
## 39
连接类型
INNER：只含两表字段满足连接条件的记录。
LEFT OUTER：还包含左表不匹配的记录；RIGHT OUTER：还含右表不匹配记录；FULL OUTER：还含两边全部不匹配记录。
外连接缺失的属性必要时用 NULL 填充。
## 40
连接条件
NATURAL：全部共有属性相等，类似自然连接；USING(A1,…,An)：列表属性相等，类似等值 θ 连接；ON(condition)：用指定条件，类似一般 θ 连接。
条件可用于内／外连接。原文说内连接未给条件则返回笛卡尔积，外连接必须给条件；具体语法依数据库实现。
## 41
同时也是顾客的员工
返回所有员工的号码与工资；若员工同时是顾客，再返回其收入。
通常偏好左外连接，因为缺失值在结果右边。Employee E LEFT OUTER JOIN Customer C ON E.empSIN=C.osin；非顾客员工的 income 为 NULL。原 SELECT 完整保留。
## 42
左外连接结果
所有员工都会保留；同时为顾客者显示收入，其他 income 为 NULL。empSIN／salary／income＝员工号码／工资／顾客收入。原表七行编号与金额保留。
## 43
顾客账户
返回有账户顾客的号码、名字、姓氏、账户号。Customer C NATURAL INNER JOIN Owns O。
没有账户的顾客不会返回。两表都有 osin，所以可用自然连接。SQL 原样保留。
## 44
嵌套 SQL 查询。
## 45
嵌套查询
包含嵌入查询（子查询）的查询。子查询可出现在 FROM、WHERE、HAVING 中；WHERE 子查询常用于额外集合操作。允许多层嵌套。
## 46
其他集合操作
IN＝属于；NOT IN＝不属于；EXISTS＝存在；NOT EXISTS＝不存在；UNIQUE＝无重复；ANY＝任意至少一个；ALL＝全部。
## 47
Lonsdale 中的账户：IN
查在 Lonsdale 有账户的顾客号码、年龄、收入。内查询连接 Account 与 Owns 并筛该分行，外查询用 C.osin IN 子查询结果。
换成 NOT IN 则查在该分行没有账户的顾客。原 SQL 保留；涉及 NULL 的额外陷阱不在原译文中擅自省略或补成确定答案。
## 48
非相关查询
前例的子查询是非相关／独立子查询：不引用外查询属性，可在外查询前只计算一次，再为外层每行检查其结果。
成本为子查询执行一次的成本，加扫描外层关系的成本。
## 49
Lonsdale 账户：EXISTS
查在该分行有账户的顾客号码、年龄、收入。子查询用 C.osin=O.osin 关联外层顾客，再连接账户、筛 Lonsdale。
EXISTS／NOT EXISTS 检查子查询非空／为空。完整原查询保留。
## 50
相关查询
子查询引用外查询属性，例如 C.osin=O.osin，因此概念上为外层每行（每位顾客）求值一次。
相关查询常低效；原文说有些 DBMS 不区分相关与非相关查询的求值。这是课件的计算模型，不是所有优化器实际必逐行执行的保证。
## 51
用 NOT EXISTS 做除法
查在所有分行都有账户的顾客姓名和号码。属于除法查询，SQL 常无直接除法运算符，可用 NOT EXISTS 或 EXCEPT。
先查全部分行名称：SELECT B.brname FROM Branch B。
## 52
更多除法与 NOT EXISTS
也能查某个顾客有账户的全部分行：连接 Account、Owns，筛 O.osin=some_customer，并匹配账户号。
原文说明 some_customer 暂为占位，后面用相关子查询修正。完整 SQL 保留。
## 53
EXCEPT 的妙用
SQ1：所有分行名；SQ2：某顾客有账户的分行名。SQ1 EXCEPT SQ2 得到他没有账户的分行；若每个分行都有账户，结果为空。
## 54
最后……
将所有部分组合起来。本页文字层只有这句话，图示／代码不能仅凭它认定译全。
## 55
最后……
组合后的查询：从 Customer 选号码与姓名，要求 NOT EXISTS（全部分行名 EXCEPT 该顾客有账户的分行名）。
内层通过 O.osin=C.osin 关联当前顾客，O.accnum=A.accnum 连接账户。原嵌套 SQL 保留，不更改标识符。
## 56
练习 5.2（续）
给定供应商、零件、报价三个模式，类型与前述相同；Catalog 记录供应商对零件报价。
用 SQL（可用 NOT EXISTS）：1. 找只供应红零件的供应商编号。2. 找供应每一种零件的供应商名称（较难）。
## 57
练习答案代码
1. 找供应红零件的供应商，并用 NOT EXISTS 排除存在非红零件者；也可“红零件供应商 EXCEPT 非红零件供应商”。
2. 对每个供应商，要求“全部零件编号 EXCEPT 其供应零件编号”为空，取不同供应商名称。原三段完整 SQL 保留。
## 58
UNIQUE 与 NOT UNIQUE
UNIQUE 检查查询无重复记录：子查询无行重复即 TRUE。每个属性值均相等时，两行相同；只有一行或空结果，也返回 TRUE。
NOT UNIQUE 检查子查询至少有两条相同行。
## 59
UNIQUE 账户
目标查只有一个账户的顾客号码、名字、姓氏。原查询对同一顾客在 Owns 中的 osin 使用 UNIQUE；它是相关查询。NOT UNIQUE 则返回至少两个账户的顾客。
若顾客没有账户，会怎样？此问题保留，不把“至多一个”误译成保证“恰好一个”。
## 60
ANY 与 ALL
ANY（部分 DBMS 称 SOME）和 ALL 允许与值集合比较，前面须有 <、≤、＝、<>、≥、>。
在 WHERE 中与子查询结果比较。IN 等价于 =ANY；NOT IN 等价于 <>ALL。
## 61
比任意一位 Bruce 更富
查收入高于至少一位名叫 Bruce 的顾客的人，返回号码与姓名。条件 income>ANY（名叫 Bruce 的收入集合）。结果收入须大于子查询至少一行的值。
## 62
比所有 Bruce 更富
查收入高于所有名叫 Bruce 的顾客的人，返回号码与姓名。条件 income>ALL（Bruce 的收入集合）。若没有名叫 Bruce 的顾客，原文说明查询返回所有顾客。
## 63
聚合。
## 64
聚合运算符
COUNT：列值的数量；SUM：和；AVG：平均；MAX：最大；MIN：最小。可应用 DISTINCT，但须谨慎！
## 65
平均收入
SELECT AVG(income) AS average_income FROM Customer，求顾客平均收入。
原文说不命名则平均值列无名称，因此使用 AS。这里用 DISTINCT 通常违背原意，因为重复收入只算一次。
## 66
Smith 家有多少不同名字？
查姓 Smith 或 smith 的顾客有多少不同名字：COUNT(DISTINCT fname) AS sm_names。
DISTINCT 很重要，否则只是统计这些姓氏的人数。原 WHERE 条件与查询保留。
## 67
聚合与 SELECT
目标：查收入最低顾客的号码与收入。原错误查询 SELECT osin,MIN(income) FROM Customer。
可能有两人并列最低，查询有何问题？课件给的规则：若 SELECT 中使用聚合，则只能含聚合，除非使用 GROUP BY。具体 SQL 标准的功能依赖例外不在此原文规则中展开。
## 68
聚合与 SELECT
前例把单个聚合值与可能多个号码混配。改为外查询返回 (osin,income)，WHERE income=(SELECT MIN(income) FROM Customer)，每对的 income 都匹配内查询的单值，允许并列最低。原 SQL 保留。
## 69
练习 5.2（续）
给定供应商、零件、报价模式（编号整数，名称／地址／颜色字符串，成本实数）。Catalog 记录各供应商报价。
1. 求零件 70 在全部供应商中的平均报价。
2. 查零件 70 报价高于其平均报价的供应商名称。
3. 查对某个零件报价高于该零件平均价的供应商编号。
## 70
练习答案代码
1. 筛 pid=70，求 AVG(C.cost)。
2. 连接供应商和报价，筛 pid=70 且报价高于该零件平均价，取供应商名称。
3. 相关子查询按当前 C.pid 求平均报价，外层筛高于平均者。原第 3 段 SELECT 同时返回 S.sid、C.pid；与题目仅求 sid 的差异保持，不静默删列。完整代码留在原文。
## 71
分组聚合
要统计每个分行有多少账户，就要按分行名分别进行多次计数。前述语法不能在单条查询中做到，可使用 GROUP BY。
## 72
按分行统计账户
SELECT brName,COUNT(accnum) AS num_acc FROM Account GROUP BY brname。
SELECT 中不是聚合的每一列，也须出现在分组列表中（按课件教学规则保留）。
## 73
HAVING 示例
统计各分行账户数，但只保留预算超过 $500,000 且账户余额总和超过 $1,000,000 的分行。
WHERE 连接账户与分行并筛预算；GROUP BY B.brname；HAVING SUM(A.balance)>1000000。HAVING 作用于每组，而非每行。
## 74
求值顺序（再述）
按原页顺序：FROM 笛卡尔积；移除不满足 WHERE 的行；移除不在 SELECT 的列；按 GROUP BY 分组；移除不满足 HAVING 的组；每组生成一行；指定 DISTINCT 时去重。
注意原文把“移除列”写在分组前，是简化且可能误导的次序；执行时不能提前丢掉后续分组／聚合需要的列。原页说法与此纠正分开保留。
## 75
练习 5.2（续）
模式仍为供应商、零件、报价，Catalog 记录各供应商报价。
1. 对每个只供应绿色零件的供应商，输出名称与供应的零件总数。
2. 对每个至少供应一个绿零件和一个红零件的供应商，输出其所供应最贵零件的名称与价格（允许并列）。
## 76
练习代码
原 SQL 实际筛“供应红色零件的供应商 EXCEPT 供应非红色零件者”，再按 S.sid 分组、输出 S.sname 与 COUNT(C.pid)。
它与上一页第 1 问要求的“只供应绿色”不一致；译文不将 red 偷改为 green。完整 SQL 及 GROUP BY 写法保留，是否需要把 sname 也列入分组须结合所用 DBMS 检查。
## 77
练习代码
先 INTERSECT 供应红色与绿色零件的供应商集合；再连接供应商、零件、报价，筛 C.cost 等于当前供应商的 MAX(cost)，返回供应商名、零件名、成本。
相关 MAX 子查询允许同一供应商有多个并列最贵零件。完整 SQL 保留原文。
