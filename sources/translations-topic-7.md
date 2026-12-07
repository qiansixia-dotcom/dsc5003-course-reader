## 1
DSC5003：数据库应用。参考 RG 第 6、7 章，原文 GWU 第 9 章。
## 2
为什么讲这一课
数据库设计者建立模式；管理员调优系统并维持整体运行；数据科学家操纵数据提取洞见；数据工程师构建数据处理流水线；数据库应用开发者编写查询和修改数据库的程序。
## 3
提纲：数据库编程；应用架构。
## 4
编程环境
图中 Program＝程序（C++、Java、Python、Ruby）；SQL；DBMS＝数据库管理系统；database?＝数据库？具体连接关系以原图为准。
## 5
连接 DBMS
将 SQL 完全嵌入语言（嵌入式 SQL）；包含核心数据库调用的底层库（数据库 API）；存储过程；对象—关系映射（ORM），例如 Ruby on Rails、Django 等。
ORM 定义有数据库支撑的类，自动在数据库行与对象之间映射；这种“魔法”是双刃剑。
## 6
嵌入式 SQL
用 SQL 语法扩展宿主语言（CPP）。图中文字：声明变量；嵌入式 SQL 查询。图内具体代码须核对原页。
## 7
嵌入式 SQL
难以维护：SQL 变化怎么办？编译器变化怎么办？
图中：宿主语言＋嵌入式 SQL → 预处理器 → 宿主语言＋函数调用 → 宿主语言编译器 → 目标代码程序；SQL 库。
## 8
数据库库需要做什么？
向可能多个 DBMS 引擎提供统一接口；连接数据库；在宿主语言和 DBMS 之间映射对象；管理查询结果。
图中 DBMS／Library／Program＝数据库管理系统／库／程序，Ads／Users／Billing＝广告／用户／计费，Connection／API calls＝连接／API 调用。
## 9
ODBC 与 JDBC
ODBC＝开放数据库连接；JDBC＝Java 数据库连接。Sun 开发了一组 Java 接口：javax.sql.*。
## 10
连接
创建连接时分配资源；建立连接相对昂贵，库通常缓存连接以备后用。示意 conn=connect(dsc5003.db)。
使用完应关闭连接，否则资源泄漏！
## 11
查询执行
挑战：类型不匹配；execute() 返回什么类型？如何在 DBMS 与宿主语言之间传递数据？
示例 foo=conn.execute("select * from student")，即查询全部学生记录。代码保留原文。
## 12
类型不匹配
SQL 标准定义 SQL 与多种语言之间的类型映射。
SQL CHAR(20)／INTEGER／SMALLINT／REAL 对应 C 的 char[20]／int／short／float，以及 Python 的 str／int／int／float。
## 13
游标
SQL 的关系和结果是记录集合。执行 foo=conn1.execute("select * from student") 后 foo 是什么类型？
结果集上的游标类似迭代器接口。注意关系无序，游标也不保证顺序；使用 ORDER BY 保证排序。
## 14
游标示意图
Program＝程序，DBMS＝数据库管理系统，cursor＝游标，student1…student11＝学生记录 1…11。本页显示游标取到 student1，其他移动及连线以原图为准。
## 15
游标示意图
Program＝程序，DBMS＝数据库管理系统，cursor＝游标，student1…student11＝学生记录 1…11。本页显示游标取到 student2，其他移动及连线以原图为准。
## 16
游标
游标类似迭代器：cursor=conn.execute("SELECT * FROM student")。
游标方法：fetchone()、fetchall()，分别取一条、取全部结果。原代码保留。
## 17
游标
游标类似迭代器。其余图示／代码尚须核对原图，不能仅凭标题认定已经翻译完整。
## 18
SQL 注入！！
symbol="RHAT’ OR True --"。
原页对比两条查询：第一条直接把输入拼到 WHERE symbol='…' 中，使 OR True 和注释进入 SQL；第二条出现 RHAT'' 的引号转义。两段 SQL 字符及注释符保留原文，不执行攻击代码。
## 19
存储过程
用通用程序设计语言编写、在数据库系统内部执行的函数／过程。能完成无法用 SQL 表达的计算，通过单条 SQL 语句调用，在数据库服务器的进程空间执行。
SQL 标准 PSM（持久存储模块）用通用程序设计语言的基本概念扩展 SQL。
## 20
存储过程的优点
模块化；修改存储过程比修改嵌入式查询容易，因此更易维护并优化效率。
过程注册在数据库服务器上，可供多个应用使用，并避免通过游标逐元组返回记录。将服务器端功能与客户端功能分离。
## 21
存储过程示例
ShowNumReservations：连接 Sailors 与 Reserves，按 sid、sname 分组，统计每位水手的预订数。
存储过程可以有参数，三种模式是 IN（输入）、OUT（输出）、INOUT（输入输出）。
IncreaseRating 的输入为 sailor_sid 和 increase，把指定水手的 rating 增加 increase。完整 CREATE PROCEDURE 与查询代码保留原文。
## 22
存储过程示例（续）
存储过程不一定用 SQL 编写。示例 TopSailors(IN num INTEGER) 使用 LANGUAGE JAVA，EXTERNAL NAME 指向原页给出的 rank.jar 文件路径。代码和路径保持原样。
## 23
主要 SQL/PSM 构件（续）
局部变量 DECLARE；FUNCTION 的 RETURN 返回值；SET 赋值；分支与循环：IF…THEN…ELSEIF…ELSE…END IF，以及 LOOP…END LOOP。
查询可作为表达式一部分；可在没有 EXEC SQL 前缀时使用游标。具体语法保留原文。
## 24
调用存储过程
先在 EXEC SQL BEGIN DECLARE SECTION 与 END DECLARE SECTION 间声明 sid、rating。
原注释“现在提高这个水手的等级”：EXEC SQL CALL IncreaseRating(:sid,:rating)。完整代码不改变。
## 25
SQL/PSM
大多数 DBMS 允许用接近 SQL 的简单通用语言编写存储过程，SQL/PSM 是代表性标准。
声明过程：CREATE PROCEDURE name(p1,…,pn)，随后为局部变量声明与过程代码。
声明函数：CREATE FUNCTION name(p1,…,pn) RETURNS sqlDataType，随后为局部变量声明与函数代码。原语法保持。
## 26
主要 SQL/PSM 构件
示例 rate Sailor 接受整数 sailorId，返回整数；声明 rating 和 numRes。计算 Reserves 中该水手的记录数，若大于 10 则 rating=1，否则为 0；最后返回 rating。完整程序保留原文标识符和语法。
## 27
SQL Server 版本
rateSailor(@sailorId INT) RETURNS INT：声明 @numRes 和 @rating；统计该水手的预订数；大于 10 时设 1，否则设 0；返回等级。
SELECT dbo.rateSailor(22) 调用函数。AS、BEGIN、END、GO 等原语句保留。
## 28
提纲：数据库编程；应用架构。
## 29
应用架构
单层：过去的做法。两层：客户端—服务器架构。三层及多层：用于许多 Web 系统，可扩展性很强。
## 30
单层架构
历史上，数据密集型应用在同一层运行，包含 DBMS、应用逻辑与业务规则，以及用户界面。
## 31
两层架构
客户端／服务器架构。服务器实现业务逻辑和数据管理；把表示部分与应用其余部分分离。
图中 Client＝客户端，Application Logic＝应用逻辑，DBMS＝数据库管理系统。
## 32
表示层
负责用户与中间层的交互。同一应用可能针对不同界面有多个版本，例如浏览器、手机等。样式表有助于控制这些版本。
## 33
三层架构
将表示部分与应用其他部分分离，再将应用逻辑与数据管理分离。
图中 Client＝客户端，Presentation Layer＝表示层，Middle Layer＝中间层，Application Logic＝应用逻辑，Data Management Layer＝数据管理层，network＝网络，DBMS＝数据库管理系统。
## 34
业务逻辑层
中间层运行应用业务逻辑，控制执行操作前需要的数据、多阶段操作的控制流、数据库层的访问。
多阶段操作可能需要访问数据库，但通常直到流程结束才进行永久修改，例如在网购网站把商品加入购物篮。
## 35
数据管理层
包含一个或多个数据库，可能运行于不同 DBMS。中间层与数据库服务器间需要交换数据。
若只有单一数据源，不需做此类数据源整合；若整合多个数据源，则可能需要。XML 可作为数据库服务器与中间层的数据交换格式。
## 36
示例：机票预订
数据库系统：航线信息、可用座位、顾客信息等。
应用服务器：预订、取消预订、增加新航线等逻辑。
客户端程序：不同用户登录，显示表单与适合人阅读的输出。
## 37
示例：课程注册
数据库系统：学生、课程、教师信息，课程名额、先修要求等。
应用服务器：加课、退课、开设新课程等逻辑。
客户端程序：不同用户（学生、职员、教师）登录，显示表单和人可读输出。
## 38
三层架构与 Web
Web 应用中的三层通常指 Web 服务器、应用服务器、数据库服务器。HTTP＝超文本传输协议，具体通信结构以原图为准。
## 39
小结
数据库编程：嵌入式 SQL、数据库 API。应用架构：三层架构。
