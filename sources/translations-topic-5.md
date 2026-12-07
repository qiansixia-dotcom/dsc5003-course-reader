## 1
DSC5003：SQL 约束与触发器。参考 RG 第 5 章，GUW 第 7 章。
## 2
SQL 约束
约束：主键、外键、一般表约束、域约束、断言；触发器。
## 3
主键与外键。
## 4
主键约束
每张表应有主键。创建主键约束规定：主键属性不能为 NULL；主键值必须唯一。违反主键约束的更新会被拒绝。
## 5
SQL Server 主键
可在 CREATE／ALTER TABLE 中用 PRIMARY KEY(<属性>)，或在界面中选属性并使用右键菜单的主键项。
默认情况下 SQL Server 在主键属性上创建聚簇索引。聚簇索引支持范围查询。
## 6
外键约束
表示两表之间的联系。若 R 的属性 {a} 外键引用 S，{a} 必须对应 S 的主键，属性数与域须一致。
R 中 {a} 的值必须也存在于 S，例外是：若不属于 R 主键，可为 NULL。S 中可以有未出现在 R 的 {a} 值。
## 7
外键定义
外键指定被引用记录更新或删除时的动作。例如 Account 外键引用 Branch：删除分行时，把其账户分配到 Granville；分行改名时级联更新。
原代码 brName 默认 'Granville'，外键引用 Branch，ON DELETE SET DEFAULT，ON UPDATE CASCADE；标识符与语句原样保留。
## 8
级联修改
可能有外键依赖链，例如分行→账户→交易。一张表的级联删除可能引起引用表的进一步删除。
任何级联删除／更新违反约束时，整个事务中止。
## 9
DBMS 中的外键
通常可用独立外键语句（接近 SQL 标准）、列名后的 REFERENCES，或图形界面指定。
被引用表发生更新／删除时：默认 NO ACTION（拒绝事务）；也可 CASCADE、SET NULL、SET DEFAULT。
## 10
引用非主键
默认引用被引用表的主键，也可以指定属性列表，放在被引用表名之后。
这些属性必须声明为候选键（UNIQUE）。SQL Server 可在 CREATE／ALTER TABLE 中指定，或在右键菜单选择 Indexes/Keys（索引／键）。
## 11
一般约束。
## 12
一般约束
一般约束或表约束针对单张表，包含在 CREATE TABLE 中；原文说它可以引用其他表。
用 CHECK 加约束说明，说明是取真／假的布尔表达式。条件为假时拒绝更新。
## 13
约束示例
检查顾客年龄大于 18，且顾客不是员工。
原 Customer 建表片段用 CustAge 检查 age>18，并尝试用 notEmp 检查 sin 不属于 Employee 的 empSIN 查询结果。原页明确标注“这不能工作”。代码原样显示，不把失败示例改成可运行示例。
## 14
DBMS 中的 CHECK
CHECK 常被限制为标量表达式之间的比较，即只含单一值的表达式，因此含 SQL 查询的表达式不被允许。
部分 DBMS 允许 CHECK 比较用户定义函数（UDF）的结果，只要函数返回标量。
## 15
UDF（SQL Server）
UDF 是 SQL Server 函数，用途与输出可不同；可返回标量或表，可用 T-SQL 或 .NET 语言编写。
用途包括模块化编程、更快执行、减少网络流量。
## 16
UDF 与 CHECK
checkEmpNotCustomer() 返回整数：连接 Employee e 与 Customer c，检查 c.cid=e.sin 的记录数；为 0 返回 1，否则返回 0。
原页给对应 CHECK 表达式 dbo.checkEmpNotCustomer = 1。函数调用写法与前页字段不一致处保留原文，不声称已验证可执行。
## 17
域与类型。
## 18
域约束
CREATE DOMAIN 创建新域，每个域有底层源类型（SQL 基本类型）。域须有名称、基本类型、限制，以及可选默认值；限制用 CHECK 定义。
域属于数据库模式，不附属于单个表模式。
## 19
域约束示例
为年龄在 0 到 18 岁之间的未成年人创建域，默认年龄设为 10（！）。原语句 minorAge INTEGER DEFAULT 10，CHECK(VALUE>0 AND VALUE<=18)，即实际边界为大于 0、至多 18。
## 20
使用域约束
CREATE TABLE 可用域替代基本类型。两个域按底层类型比较，例如年龄域与账户号域只是两个整数的比较。
SQL 也允许创建不同类型（distinct types），使不同类型的值不能互相比较。
## 21
创建类型
CREATE TYPE 定义新类型。CREATE TYPE Ages AS INTEGER；CREATE TYPE Accounts AS INTEGER。
年龄和账户号之间的赋值／比较因此不合法，但可显式把一种类型转换为另一种。
## 22
SQL Server 基本类型
bigint：8 字节；binary(n)：定长二进制；bit：单比特；char(n)：定长字符。
date：年-月-日；datetime：日期时间；datetime2：更大范围；datetimeoffset：包含时区。
decimal：可选精度与小数位；float：近似值；image：变长二进制；int：4 字节。
money：8 字节货币；nchar(n)：定长 Unicode；ntext：变长 Unicode；numeric：等同 decimal。
nvarchar(n|max)：变长 Unicode；real：4 字节浮点；smalldatetime：有限范围；smallint：2 字节。
smallmoney：4 字节货币；sql_variant：容纳多种类型；text：变长文本；time：时间（非日期）。
tinyint：1 字节；uniqueidentifier：用于键；varbinary(n|max)：变长二进制；varchar(n|max)：变长字符。按课件列举保留，不作为最新推荐清单。
## 23
创建 SQL Server 类型
SQL Server 支持与 SQL 标准相似的建类型语法：CREATE TYPE SSN FROM varchar(11)。
## 24
断言。
## 25
断言
表约束只作用于一张表。断言独立于 CREATE TABLE；类似域约束，是数据库模式中的独立语句。
数据库每次更新均检查断言，因此可能有较大开销。T-SQL（Microsoft SQL）不实现断言。
## 26
断言示例
检查分行资产大于所持账户余额总和。
CREATE ASSERTION assetCoverage 用 CHECK NOT EXISTS 查找资产小于该分行 SUM(balance) 的分行；可阻止 Branch 与 Account 两表中的违规变更。
原代码实际禁止“小于”，允许相等，与“大于”的文字存在边界差异；译文不静默更改代码。
## 27
断言的限制
有些约束无法用表约束或断言按此方式建模。若每位顾客须至少一个账户，每个账户也须至少一个顾客，建立断言可检查，但会阻止增加新顾客或新账户！
## 28
触发器。
## 29
触发器
DBMS 对指定变化作出响应而调用的过程。带有关联触发器的数据库称主动数据库。
原文说多数商业数据库提供触发器，且其属于 SQL 标准。满足触发条件时执行动作；一般 SQL 约束通常只会拒绝事务。
## 30
为什么使用触发器？
实现业务规则，例如账户透支时创建新贷款；维护相关表的数据，例如底层数据变化时更新派生属性、维护汇总数据。
许多触发动作也能由存储过程实现（SQLite 不支持存储过程）。
## 31
触发器组成
事件：指定的数据库修改，可为插入、删除、更新，可限定特定表。原文说触发器可在事务前／后触发。
另外两部分：条件、动作。
## 32
触发器组成
事件；条件；动作。条件为布尔表达式或查询：查询答案非空视为真，否则为假。条件为真时执行触发动作。
## 33
触发器组成
事件、条件、动作。动作范围很广，例如执行查询、修改数据库、建新表、调用宿主语言过程。
## 34
触发器语法
SQL 标准给出触发器语法，实际系统间有所差异。主要 DBMS 与 SQL 标准共有许多触发器特征。
## 35
SQLite 触发器示例
添加顾客数据时发消息。事件：向 Customer 插入；条件：始终成立；动作：停止插入并打印消息。
对事件影响的每行都执行（耗时！）。原示例 reminder 在 AFTER INSERT 后 SELECT RAISE(ABORT,'Notify Customer Relations')，消息为“通知客户关系部门”。完整代码保留。
## 36
SQLite 触发器语法
CREATE TRIGGER [IF NOT EXISTS] trigger_name；[BEFORE|AFTER|INSTEAD OF] [INSERT|UPDATE|DELETE]；ON table_name；[WHEN condition]；BEGIN statements; END。
图注：table_name 是触发器作用的表。方括号为语法选项，完整原式保留。
## 37
SQLite 触发器语法
同原页 CREATE TRIGGER 语法：指定触发器名、触发时机和事件、表、可选条件，以及 BEGIN／END 内的语句。
本页标注“触发器作用的表”和“事件”，对应原式的 ON table_name 与 INSERT／UPDATE／DELETE。
## 38
SQLite 触发器语法
原 CREATE TRIGGER 语法保留：可指定 IF NOT EXISTS、BEFORE／AFTER／INSTEAD OF，事件 INSERT／UPDATE／DELETE，表名、WHEN 条件及 BEGIN／END 语句。
图注：作用的表、事件、执行的动作。
## 39
SQLite 触发事件
原文列出删除、插入、更新或三者组合；BEFORE／AFTER 表示在所述操作前／后，INSTEAD OF 表示用触发器代替触发语句；并声称每表每种操作只允许一个 INSTEAD OF 触发器。
这些是课件表述，不能直接视作已核实的 SQLite 规则；实际 SQLite 的事件语法、视图限制和多触发器行为须另查官方文档。
## 40
触发动作
某些 DBMS 中触发动作几乎可以做任何事，例如执行 SQL。
SQL Server 示例 reminder2：Customer 插入后调用 msdb.dbo.sp_send_dbmail；使用原配置、收件人，正文为“别忘了为销售团队打印报告”，主题为“提醒”。地址和代码原样保留，不发送邮件。
## 41
触发条件
条件放在 IF 语句中。IF 后应跟布尔表达式，通常为 SQL 表达式，例如 IF EXISTS(子查询)。触发器中的 IF 可含 ELSE。
## 42
余额限制
文字要求：拒绝余额超过当前最高余额两倍的新账户插入。
原代码却为 BEFORE INSERT ON Transactions，WHEN NOT EXISTS(select * from Account where balance*2 < NEW.balance)，动作 RAISE(ABORT,余额不足的无效交易)。代码与文字的表名和比较逻辑不一致，原样保留，不冒充正确实现。
部分 DBMS 也可用带 UDF 的 CHECK 实现类似规则。
## 43
SQLite 的 RAISE 函数
RAISE(ROLLBACK,…)、RAISE(ABORT,…)、RAISE(FAIL,…)：终止当前查询，执行指定的 ON CONFLICT 处理并给出错误消息。
RAISE(IGNORE)：终止当前触发器剩余部分、引发触发器的语句及后续触发器。具体回滚范围不能由这里的简述混为一谈。
## 44
NEW 与 OLD
NEW 引用新行，可用于 INSERT 和 UPDATE。
OLD 引用旧行，可用于 UPDATE 和 DELETE。
## 45
无效交易
禁止金额大于付款方余额的无效交易。
balance1 在 Transactions 插入前，查询 Account 中 aid=NEW.aidFrom 的余额；若小于 NEW.amount，则 RAISE(ABORT,'This transaction is invalid. Insufficient balance.')，意为“交易无效，余额不足”。完整代码保持。
## 46
调整余额
将交易金额从相关账户扣除／加入。
balance2 在 Transactions 插入前，若付款账户余额≥NEW.amount，则从 aidFrom 账户减去金额，给 aidTo 账户加上金额。完整 UPDATE 条件和代码保留。
## 47
INSTEAD OF
作用于视图。SQLite 视图只读，不允许直接 INSERT、UPDATE、DELETE；INSTEAD OF 触发器使视图可修改。
原语法 CREATE TRIGGER…INSTEAD OF [DELETE|INSERT|UPDATE OF column_name] ON table_name BEGIN statements END 保留不改。
## 48
向 AccountInfo 插入
视图 AccountInfo(aid,cid,name,brName,balance) 将 Account A 与 Customer C 按 cid 连接，提供账户编号、顾客编号、姓名、分行名、余额。
触发器 insert_account_info1 在代替视图插入时，若 Branch 不存在 NEW.brName，便插入该分行。原页未包含插入 Account 的后续动作，不擅自补成完整账户创建实现。
## 49
触发器小结
触发器用途很多：执行业务规则（原文写 business rows）、增加数据库功能等。
触发器有开销，SQLite 为逐行执行。能用主键、外键和简单 CHECK 强制的约束应优先使用它们；触发器应尽可能高效。
