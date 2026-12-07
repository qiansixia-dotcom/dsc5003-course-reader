## 1
DSC5003：设计理论。参考 RG 第 19 章，原文 GWU 第 3 章。
## 2
简单示例
设计理论研究如何表示数据以避免异常。设计 1 为“学生、课程、教室”一张表；设计 2 分为“学生、课程”和“课程、教室”两表。Mike、Mary、Sam、5003、LT-5 等原表值不改变。
## 3
四类异常之一
哪里有问题？若每门课只在一间教室上课，表中就包含冗余信息。Student／Course／Room＝学生／课程／教室；原表值保留。
## 4
四类异常之二
哪里有问题？若只更新一个元组的教室号，会得到不一致的数据，即更新异常。原表把 Mary 的教室变为 LT-10，其他行仍为 LT-5。
## 5
四类异常之三
哪里有问题？如果所有人都退课，就丢失该课程在哪间教室的信息，即删除异常。表列为学生、课程、教室。
## 6
四类异常之四
哪里有问题？类似地，没有学生时就无法预订教室，即插入异常。原表含已有课程记录，并尝试登记 8005／7303。
## 7
消除异常
这样更好吗？为什么可能更好？如何找到这种分解？分别检查冗余、更新异常、删除异常、插入异常。
两表为“学生、课程”和“课程、教室”，原记录保持。
## 8
范式
第一范式（1NF）：全部表是平坦的。第二范式：1NF，且非主属性不函数依赖于候选键的一部分。
BCNF：没有坏的函数依赖。第三、第四、第五范式参见教材。FD＝函数依赖。
## 9
第一范式（1NF）
1NF 约束：类型必须是原子的！左表 Courses 中放入集合 {CS145,CS229} 等，违反 1NF；右表将课程拆成多行，符合第一范式。Student＝学生，Courses＝课程，姓名及课程编号保持原样。
## 10
函数依赖
A→B 意味着“任意两个元组若在 A 上相同，则在 B 上也相同”。
定义：A、B 为属性集。若对任意 t1、t2，t1[A]=t2[A] 蕴含 t1[B]=t2[B]，则称 A 函数决定 B，记 A→B，称为函数依赖。
## 11
函数依赖图示
再次定义：在 R 中，给定属性集 A={A1,…,Am} 和 B={B1,…,Bn}。本页只给出定义开头及属性分组，后续条件见接下来的原页。
## 12
函数依赖图示
在 R 中给定 A={A1,…,Am}、B={B1,…,Bn}；若对 R 中任意 ti、tj 满足下述条件，则 A→B 成立。本页显示两元组与属性组，条件在后页续写。
## 13
函数依赖图示
给定 A={A1,…,Am}、B={B1,…,Bn}。检查任意 ti、tj：ti[A1]=tj[A1] 且 ti[A2]=tj[A2] 且……且 ti[Am]=tj[Am]。
图注：若 t1、t2 在这里相同……。结论在后页出现，本页不补写为已显示内容。
## 14
函数依赖图示
给定 A={A1,…,Am}、B={B1,…,Bn}，若任意 ti、tj 在全部 A 属性上相同，则它们在全部 B 属性上也相同，A→B 成立。
图注：“如果 t1、t2 在这里相同……它们在这里也相同！”各下标、等式和行号保留原文。
## 15
示例
下列 FD 在本表成立还是不成立：Position→Phone；Phone→Position；Phone,Name→Position。
EmpID＝员工编号，Name＝姓名，Phone＝电话，Position＝职位；Clerk＝文员，Salesrep＝销售代表，Lawyer＝律师。原记录及号码保留。
## 16
练习 1
判断以下 FD 是否在表中成立：Name→Color；Name→Price；Category→Department；Name,Category→Price；Color,Category→Color。
列为名称、类别、颜色、部门、价格；Gadget＝小器件，Stationary 按原文为文具类，Green＝绿色，Toys＝玩具，Office-supply＝办公用品，产品名及数值原样保留。
## 17
练习 2
找出至少三个在本表不成立的函数依赖：{ }→{ }，{ }→{ }，{ }→{ }。
表的 A、B、C、D、E 以及所有原数值保留，不在译文中提前给答案。
## 18
有趣的观察：FD 推导
已知 1. Name→Color；2. Category→Department；3. Color,Category→Price。
Name,Category→Price 总成立吗？从应用领域知道一个关系满足某些 FD，并不意味着已找到它满足的全部 FD；已知依赖可能蕴含更多依赖。
## 19
推导问题
一组 FD 是否蕴含另一个 FD？这称为推导问题。
原文给出称为 Armstrong 规则的三条简单规则：拆分／合并；约简；传递性。
## 20
1. 拆分／合并
A1,…,Am → B1,…,Bn。属性分组示意与符号保留原页。
## 21
1. 拆分／合并
A1,…,Am→B1,…,Bn 等价于以下 n 个 FD：A1,…,Am→Bi，i=1,…,n。
## 22
1. 拆分／合并
反过来，A1,…,Am→Bi（i=1,…,n）等价于 A1,…,Am→B1,…,Bn。
## 23
2. 约简／平凡依赖
对任意 j=1,…,m，A1,…,Am→Aj。
## 24
3. 传递性
A1,…,Am→B1,…,Bn，且 B1,…,Bn→C1,…,Ck。本页先列前提，后页给结论。
## 25
3. 传递性
A1,…,Am→B1,…,Bn 且 B1,…,Bn→C1,…,Ck，蕴含 A1,…,Am→C1,…,Ck。
## 26
推导出的 FD
已知 Name→Color；Category→Dept.；Color,Category→Price。还有哪些／多少个 FD 成立？
例：4. Name,Category→Name；5. →Color；6. →Category；7. →Color,Category；8. →Price。每一步使用哪条规则？原页的问号留作练习，不提前补答案。
## 27
推导出的 FD
已知同前。例中使用规则：第 4、6 步为平凡依赖；第 5 步用传递性（4→1）；第 7 步拆分／合并（5＋6）；第 8 步传递性（7→3）。
能否用算法化的方法完成这件事？属性 Name／Category／Color／Dept.／Price 分别为名称／类别／颜色／部门／价格。
## 28
属性集闭包
给定属性 A1,…,An 和函数依赖集 F，闭包 {A1,…,An}⁺ 是满足 {A1,…,An}→B 的全部属性 B 的集合。
例 F：name→color，category→department，color,category→price。
{name}⁺={name,color}；{name,category}⁺={name,category,color,dept,price}；{color}⁺={color}。
## 29
闭包算法
初始 X={A1,…,An}，给定 FD 集 F。重复直到 X 不再改变：若 F 中有 {B1,…,Bn}→C，且 {B1,…,Bn}⊆X，则把 C 加入 X。返回 X，作为 X⁺。
## 30
闭包算法
从 X={A1,…,An} 出发，反复应用“左部已在 X 中则加入右部”的 FD，直到 X 不变，返回闭包。
F：name→color，category→dept，color,category→price。本页初值 {name,category}⁺ 从 {name,category} 开始。
## 31
闭包算法
同样反复应用左部包含于 X 的 FD 并加入右部，直到不变。
给定 name→color，category→dept，color,category→price；从 {name,category} 增加 color，得到 {name,category,color}。原页所有中间集合与算法代码保留。
## 32
闭包算法
继续对相同 F 求闭包：{name,category} → 加 color → 再加 dept，得到 {name,category,color,dept}。算法仍是反复应用左部包含于 X 的 FD，至 X 不变后返回。
## 33
闭包算法
同一示例继续加 price，最终得到 {name,category,color,dept,price}。
算法：起始 X，反复检查 F 中左部已包含于 X 的依赖并加入右部；X 不变时返回 X⁺。原页全部中间集合保持。
## 34
练习 3
R(A,B,C,D,E,F)，FD 为 AB→C、AD→E、B→D、AF→B。
计算 {A,B}⁺={A,B,…}；计算 {A,F}⁺={A,F,…}。留空由学生求解。
## 35
练习 4
找出 AB→C、AD→B、B→D 蕴含的全部 FD。
要求：非平凡（无须返回 AB→A）；右部只含一个属性（无须返回 AB→CD）。
## 36
回顾
1. 函数依赖：什么是 FD？2. 推导问题：一组 FD 是否蕴含另一个 FD？3. 闭包：如何计算属性闭包？
## 37
修复异常：总体思路
两步：在表中寻找“坏”FD；不断将表分解为子表，直到不再有坏 FD。类似调试过程。
示例把学生／课程／教室分为学生／课程与课程／教室，原值不变。
## 38
修复异常：提纲
“好”与“坏”FD；BCNF；分解。
## 39
“好”与“坏”FD
EmpID→Name,Phone,Position 是好 FD，因为 EmpID 可以决定全部属性，EmpID 是键。
Position→Phone：原页称坏 FD，并写“因为 Phone 不能决定一切”（原句左部／理由用词不一致，不能静默改成另一个断言）。表列为员工编号、姓名、电话、职位，原值保留。
## 40
练习
Student,Course→Room：好 FD！Course→Room：坏 FD！(Student,Course) 是键。
表列为学生、课程、教室，示例记录保留。
## 41
“坏”FD 有什么问题？
若 X→Y 是坏 FD，则 X 决定一部分属性，使那些属性值可能重复。回想：这意味着冗余，而这种冗余可导致数据异常。原学生／课程／教室记录保留。
## 42
提纲：“好”与“坏”FD；BCNF；分解。
## 43
BCNF
主要思想：X→A 中，若 X 是键则为“好 FD”；原文接着说“换言之，若 A 是全部属性的集合”。否则为“坏 FD”。尝试消除坏 FD！
这里照录课程表述；非平凡依赖的左部能决定全关系全部属性，是判断 BCNF 的关键。
## 44
BCNF
若 R 中任一非平凡 FD {A1,…,An}→B 的左部都是 R 的键，则 R 为 BCNF。
等价表述：对所有属性集 X，要么 X⁺=X，要么 X⁺=全部属性。即不存在“坏”FD。
## 45
示例
键是什么？{PhoneNumber}。{SIN}→{Name,City} 不是好 FD，因为 SIN 不是键，所以不在 BCNF。问：该表在 BCNF 吗？
Name／SIN／PhoneNumber／City＝姓名／社会保险号码／电话号码／城市。姓名、号码与 Vancouver／Burnaby 等原值保留。
## 46
示例
现在在 BCNF 中！{SIN}→{Name,City} 现在是好 FD，因为 SIN 是这张子表的键。
分解成姓名／SIN／城市以及 SIN／电话号码两表；全部原记录保持。
## 47
BCNF 分解算法
BCNFDecomp(R)：本页只显示算法名，步骤见后续页。
## 48
BCNF 分解算法
BCNFDecomp(R)：找一个非平凡的坏 FD X→Y。X 不是键，即 X⁺≠全部属性。
## 49
BCNF 分解算法
找非平凡坏 FD X→Y；若找不到则返回 R。没有坏 FD，就已在 BCNF！
## 50
BCNF 分解算法
找非平凡坏 FD X→Y；没有则返回 R。把 R 分为两部分，其中一张表为 X⁺。第二张表的文字层式子排版不完整，须核对原图，不能把“X+”一律误读为加法。
## 51
BCNF 分解算法
找非平凡坏 FD，无则返回 R；分解 R。一张表是 X⁺，另一张表是 X∪(R−X⁺)，原页写作 X+(R−X+)。这里区分属性并集与闭包上标；具体原式看左侧。
## 52
BCNF 分解算法
找非平凡坏 FD X→Y；无则返回 R；分解 R 为上述两子表；返回 BCNFDecomp(R1)、BCNFDecomp(R2)，递归直到没有坏 FD。
## 53
BCNF 分解算法
找坏 FD；没有则返回；分解并递归 R1、R2。
图注：“只查看给定集合中的 FD”；“需要推导出 R1、R2 的全部 FD”。是否有删除线或强调对应以原图为准，不能把抽取出的两句话拼成矛盾的算法步骤。
## 54
示例
Course→Room。将学生／课程／教室分解为学生／课程与课程／教室，原示例中的学生、课程号和教室号保持。
## 55
练习 2
R(A,B,C,D,E)，已知 A→BC、C→D。
使用 BCNFDecomp：找非平凡坏 FD；没有则返回；分成 X⁺ 和 X∪(R−X⁺)；对子表递归。原题不在翻译中添加解答。
## 56
提纲：“好”与“坏”FD；BCNF；分解。
## 57
一般分解
R(A1,…,An,B1,…,Bm,C1,…,Cp)。R1 是 R 在 A、B 属性上的投影；R2 是 R 在 A、C 属性上的投影。原式下标保持。
## 58
无损分解
图中分解是无损的。Name／Price／Category＝名称／价格／类别；Gadget＝小器件，Camera＝相机，Gizmo／OneClick 为产品名。原页的 19.99、24.99 及所有行不改。
## 59
无损分解
若 R＝R1⋈R2，则 R 分解为 (R1,R2) 是无损的。图示 R 的属性为 A、B、C，R1 为 A、B，R2 为 A、C，各属性下标保持原文。
## 60
有损分解
但有时并不是无损的。这里有什么问题？图中把名称／价格／类别分为名称／类别和价格／类别。产品名、价格和类别按原表保留，不在翻译中提前补出错误连接结果。
## 61
无损分解
BCNF 分解总是无损的，为什么？若 {A1,…,An}→{B1,…,Bm}，则按共同 A 属性分出的 AB 与 AC 是无损分解；无须 A→C。
无损分解：R＝R1⋈R2。
## 62
BCNF 的一个问题
给定 Unit→Company、Company,Product→Unit。依据坏 FD Unit→Company 分解；{Unit}⁺={Unit,Company}。
两子表为 Unit／Company 和 Unit／Product，丢失了依赖 Company,Product→Unit！Unit／Company／Product 分别为单位／公司／产品，属性名保持原符号。
## 63
问题
原表 R 有依赖集 F；分解为 BCNF 表 R1、R2…，各有本地依赖 F1、F2…。
分别插入满足各表本地 FD 的元组，重构后却可能违反跨表 FD。实际问题：为强制此 FD，每次插入都要重构 R！
## 64
权衡
不同范式在“避免分解带来的问题”和“消除冗余”之间权衡。
原文说 BCNF 仍最常见，同时要加额外步骤追踪丢失的 FD；此处作为课件表述保留，不当作已核实的行业统计。
## 65
小结
范式：1NF、2NF、BCNF。函数依赖：闭包、好与坏 FD。BCNF 与分解。
