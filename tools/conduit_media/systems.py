"""Additional mechanical assemblies. Coordinates are relative to the equipment base."""

def transformer():
    # Tank, oil conservator, high/low voltage bushings and side radiator banks.
    for y in [-.491,.491]:
        box(0,y,.091,2.67,.175,.168,'frame')
        for x in [-1.2,1.2]:bolt(x,y,.18,'Z',.033)
    box(0,0,.91,2.27,1.206,1.46,'alloy',.054)
    for z in [.216,1.64]:
        box(0,0,z,2.354,1.272,.095,'steel')
    for pole in range(3):
        x=(pole-1)*.67
        for y,r,h in [(-.315,.108,.55),(.265,.132,.94)]:
            cyl(x,y,1.744,r*1.34,.14,'case')
            cyl(x,y,1.806+h/2,r*.66,h,'ceramic')
            for k in range(9):
                z=1.85+(h-.11)*k/9
                cyl(x,y,z,r*(1-.14*k/9),h*.044,'ceramic')
            cyl(x,y,1.816+h,r*.66,.077,'brass')
            cyl(x,y,1.894+h,r*.24,.1,'copper')
    for a in (-1,1):
        for b in (-1,1):
            for k in range(15):
                x=a*(.61+k*.054)
                box(x*.771,b*.835,.92,.026,.44,1.081,'alloy',.004)
                box(x*.771,b*1.04,.92,.031,.018,1.082,'steel',.003)
            for z in [.394,1.435]:
                cyl(a*.71,b*.788,z,.057,.71,'steel','X')
                wire([(a*.51,b*.541,z),(a*.51,b*.806,z),(a*.73,b*.806,z)],.041,'alloy')
        for z in [.58,.83,1.08,1.33]:
            box(a*1.146,0,z,.044,1.161,.064,'case')
        for x in (-.26,.26):
            box(x,a*.606,.864,.071,.063,1.235,'steel')
    cyl(1.283,0,2.092,.251,1.276,'alloy','Y',48)
    for y in [-.515,.515]:
        ring(1.283,y,2.092,.253,.019)
        box(1.2,y,1.71,.118,.084,.392,'frame')
    for y in [-.644,.644]:cyl(1.283,y,2.092,.056,.045,'steel','Y')
    wire([(1.27,.321,1.866),(1.27,.321,1.748),(.993,.321,1.748),(.993,.321,1.526)],.049,'steel')
    box(0,-.71,.962,.457,.204,.598,'case')
    controls(0,-.815,1.039,.311,.183)
    vent(0,-.817,.809,.311,.122,6)
    for x in [-.188,.188]:
        for z in [.724,1.196]:bolt(x,-.815,z,r=.014)


def generator():
    # Engine and alternator coupled on two skids with a radiator and exhaust silencer.
    for y in (-.483,.483):
        box(0,y,.081,3.19,.152,.156,'case',.015)
        box(0,y,.178,3.22,.164,.036,'alloy')
    for x in [-1.248,-.63,.64,1.19]:box(x,0,.138,.206,1.02,.141,'frame')
    box(-.113,0,.432,1.426,.585,.439,'alloy')
    cyl(-.113,0,.654,.35,1.563,'case','X',36)
    for a in (-1,1):
        box(-.118,a*.255,.788,1.529,.33,.459,'guard',.032,R('X',-a*34))
        for i in range(8):
            x=-.747+.18*i
            box(x,a*.376,.986,.161,.324,.141,'case',.017,R('X',-a*35))
            box(x,a*.421,1.031,.119,.2,.076,'alloy',.01,R('X',-a*35))
            wire([(x,a*.403,.904),(x,a*.52,.83),(x,a*.521,.674)],.033,'steel',.08)
            for k in (-1,1):bolt(x+.04*k,a*.45,1.079,'Z',.009)
        cyl(-.118,a*.517,.643,.064,1.441,'alloy','X')
        cyl(-.118,a*.118,1.056,.071,1.378,'steel','X')
        for x in (-.69,-.329,.126,.488):cyl(x,a*.517,.643,.077,.045,'steel','X')
        wire([(.546,a*.506,.65),(.756,a*.506,.65),(.756,a*.506,1.283),(.756,0,1.283),(.334,0,1.283)],.052,'alloy',.163)
    cyl(-.121,0,1.342,.114,1.267,'alloy','X',36)
    for x in (-.655,.39):
        cyl(x,0,1.342,.123,.039,'steel','X')
        box(x,0,1.172,.053,.092,.21,'frame')
    wire([(-.72,0,1.342),(-.898,0,1.342),(-.898,0,1.621)],.064,'steel',.111)
    cyl(-.898,0,1.622,.053,.012,'recess')
    cyl(1.073,0,.601,.369,.886,'case','X',36)
    for k in range(20):
        a=k*pi/10
        box(1.08,.354*sin(a),.604+.354*cos(a),.555,.053,.063,'alloy',.005,R('X',-k*18))
    for x in [.696,1.443]:
        cyl(x,0,.604,.388,.096,'alloy','X',36)
    fan(1.537,0,.603,.306,'X')
    box(1.053,0,1.056,.498,.471,.292,'case',.021)
    controls(1.055,-.236,1.047,.31,.19)
    box(-1.327,0,.778,.255,1.133,1.227,'frame',.027)
    for k in range(28):
        box(-1.465,(k-13.5)*.036,.782,.029,.017,1.043,'alloy',.002)
    for z in [.286,.766,1.259]:box(-1.481,0,z,.031,1.095,.039,'case')
    wire([(-.67,-.173,.936),(-.956,-.173,.936),(-.956,-.173,1.169),(-1.277,-.173,1.169)],.061,'rubber',.163)
    for i in range(3):cyl(-.667+i*.16,-.385,.404,.062,.209,'ceramic')

def meter():
    # Panel meter with detachable terminal blocks and waveform display.
    box(0,0,.706,1.4,.951,1.405,'frame',.044)
    box(0,-.465,.706,1.457,.133,1.437,'alloy',.038)
    box(0,-.536,.706,1.401,.038,1.397,'frame',.024)
    box(0,-.563,.841,1.147,.03,.831,'recess',.02)
    box(0,-.583,.836,1.046,.011,.742,'control')
    for i in range(5):box(0,-.591,.551+i*.134,.957,.004,.004,'alloy',0)
    for j in range(9):box((j-4)*.11,-.591,.814,.003,.004,.584,'alloy',0)
    for start,c in [(0,'light'),(2.094,'warning'),(4.189,'signal')]:
        for k in range(48):
            f=lambda a:((a-24)*.019,-.596,.805+sin(a/48*pi*3+start)*.18)
            rod(f(k),f(k+1),.005,c,6)
    for x in [-.471,-.343,.283,.407]:box(x,-.594,1.148,.076,.006,.023,'light',0)
    for x in (-.608,.608):
        for z in (.113,1.316):bolt(x,-.56,z,r=.032)
    for i in range(5):
        x=(i-2)*.198
        cyl(x,-.564,.237,.076,.054,'case','Y')
        box(x,-.594,.237,.05,.008,.013,'ceramic')
        if i in (1,3):box(x,-.594,.237,.013,.008,.052,'ceramic')
    for y in [-.15,.017,.186]:
        for a in [-1,1]:
            vent(a*.705,y,.744,.103,.866,19,True)
    for z in [.314,1.081]:
        box(0,.492,z,1.108,.176,.277,'green')
        for i in range(8):
            x=(i-3.5)*.129
            box(x,.574,z,.089,.08,.191,'case')
            bolt(x,.621,z+.038,r=.031)
            cyl(x,.615,z-.04,.026,.027,'brass','Y',14)
    box(0,.493,.686,.521,.084,.193,'steel')
    for x in [-.125,.125]:box(x,.539,.686,.181,.021,.114,'recess')
    for y in [.221,.323]:
        for j in range(13):box((j-6)*.085,y,1.414,.046,.075,.009,'recess',0)


def enclosure():
    chassis(.843,1.068,2.241)
    for a in (-1,1):
        for b in (-1,1):
            x,y=.319*a,.431*b
            box(x,y,1.101,.059,.041,1.892,'steel')
            for i in range(39):box(x,y+.021*b,.198+i*.046,.02,.005,.024,'recess',0)
        for z in [.395,1.077,1.839]:
            box(a*.342,0,z,.048,.873,.06,'alloy')
            box(a*.39,0,z,.049,.954,.077,'frame')
        for j in range(6):
            x=(j-2.5)*.105
            box(x,a*.505,2.103,.066,.072,.055,'recess')
    # Open hinged rear panel.
    rot=R('Z',45)
    mid=Vector((-.382,.532,1.127))+rot@Vector((.387,0,0))
    box(*mid,.765,.033,1.95,'case',.013,rot)
    for j in range(46):
        pos=mid+rot@Vector((0,.022,(j-22.5)*.037))
        box(*pos,.683,.011,.019,'recess',0,rot)
    for x in (-.29,.29):
        for y in (-.33,.33):cyl(x,y,2.273,.063,.015,'recess')
    for z in (.382,.708,1.213):
        box(0,0,z,.624,.889,.035,'alloy')
        for j in range(9):
            box((j-4)*.06,0,z+.02,.029,.674,.006,'frame',0)

def switch():
    box(0,0,.251,2.88,1.531,.444,'case',.022)
    box(0,-.772,.257,2.892,.076,.437,'frame')
    for i in range(16):
        x=(i-7.5)*.149-.097
        for j in range(2):
            z=.158+.187*j
            box(x,-.822,z,.139,.057,.142,'tin',.005)
            box(x,-.853,z,.119,.021,.121,'recess',.003)
            box(x,-.867,z,.09,.009,.063,'control',.002)
            for k in [-1,1]:box(x+.018*k,-.874,z,.021,.007,.036,'recess',0)
            cyl(x,-.86,z+.057,.0055,.016,'signal' if (i+j)%4 else 'warning','Y',8)
    for a in [-1,1]:
        box(a*1.489,-.763,.249,.128,.078,.458,'alloy')
        for z in [.106,.392]:bolt(a*1.487,-.813,z,r=.022)
        for i in range(6):vent(a*1.443,-.57+i*.222,.259,.178,.279,8,True)
    for j in range(3):cyl(1.274,-.813,.185+j*.071,.014,.016,'signal' if j!=1 else 'warning','Y')
    for x in (-1.15,-.693,-.231,.231,.693,1.15):
        box(x,.757,.258,.43,.054,.386,'recess')
        for j in range(11):box(x,.796,.258+(j-5)*.029,.375,.012,.014,'alloy',0)
        for d in [-1,1]:bolt(x+d*.178,.792,.436,r=.012)
    for x in [-.991,-.35,.35,.991]:
        for j in range(12):box(x+.038*(j-5.5),.403,.477,.018,.407,.009,'recess',0)
    box(-1.115,-.568,.477,.42,.054,.01,'accent')
    box(-.829,-.568,.477,.09,.054,.01,'ceramic')

def distribution():
    box(0,0,.309,3.064,.91,.493,'case',.026)
    box(0,-.47,.306,3.094,.079,.501,'frame')
    controls(-1.176,-.512,.32,.421,.25)
    for i in range(8):
        x=-.75+i*.291
        box(x,-.514,.31,.245,.061,.349,'rubber',.022)
        for d in (-1,1):box(x+d*.045,-.55,.344,.023,.017,.083,'recess')
        cyl(x,-.55,.245,.021,.01,'recess','Y')
        cyl(x,-.56,.445,.008,.01,'signal','Y',10)
        box(x,.467,.311,.201,.064,.27,'recess')
        for d in [-1,1]:bolt(x+d*.06,.502,.311,r=.021)
        for k in [-1,1]:box(x,.019+k*.19,.555,.166,.047,.009,'alloy')
    for a in [-1,1]:
        box(a*1.591,-.451,.308,.153,.076,.5,'alloy')
        for z in (.146,.442):bolt(a*1.592,-.49,z,r=.028)
        vent(a*1.53,.024,.319,.631,.28,11,True)
    wire([(-1.17,.457,.331),(-1.17,.654,.331),(-.722,.654,.331),(-.722,.738,.101),(-.17,.738,.101)],.073,'rubber',.131)
    cyl(-.17,.738,.1,.096,.231,'rubber','X')
    for y in (-.041,.041):cyl(.004,.738+y,.102,.021,.12,'brass','X',10)

def manifold():
    for x,c in [(-.32,'supply'),(.32,'return')]:
        cyl(x,0,1.282,.102,2.137,'tin','Z',36)
        for z in [.213,2.342]:
            cyl(x,0,z,.146,.048,'alloy')
            cyl(x,0,z+.034,.14,.021,c)
            cyl(x,0,z+.076,.129,.052,'tin')
            for i in range(6):bolt(x+.112*cos(i*pi/3),.112*sin(i*pi/3),z+.104,'Z',.012)
        for j in range(11):
            z=.431+j*.171
            cyl(x,-.134,z,.054,.158,'steel','Y')
            cyl(x,-.201,z,.067,.09,'alloy','Y',8)
            cyl(x,-.254,z,.063,.053,c,'Y')
            cyl(x,-.29,z,.052,.024,'tin','Y')
            cyl(x,-.306,z,.035,.019,'recess','Y')
            cyl(x,-.318,z,.014,.013,'brass','Y')
        for z in [.468,1.211,1.977]:
            cyl(x,0,z,.125,.051,'case')
            box(x,.133,z,.155,.093,.049,'case')
        cyl(x,0,.122,.089,.202,'brass')
        cyl(x,0,2.516,.072,.222,'brass')
        cyl(x,0,2.625,.093,.072,'alloy')
        cyl(x,0,2.667,.066,.014,'recess')
    for z in [.486,1.205,1.987]:box(0,.213,z,.91,.072,.071,'frame')
    for j in (1,5,9):
        z=.431+j*.171
        wire([(-.321,-.301,z),(-.322,-.49,z),(-.102,-.6,z),(-.104,-.631,z+.149),(.309,-.498,z+.17),(.322,-.306,z+.171)],.022,'rubber',.122)

def batteries():
    chassis(1.09,.831,2.028)
    for i in range(6):
        z=.297+i*.259
        box(0,0,z-.106,.978,.776,.039,'alloy')
        for j in range(7):
            x=(j-3)*.134
            box(x,-.011,z,.121,.596,.174,'case',.011)
            box(x,-.316,z,.111,.027,.133,'frame')
            for k in [-1,1]:
                cyl(x,-.337,z+.034*k,.015,.023,'return' if k==1 else 'supply','Y')
                cyl(x,-.352,z+.034*k,.009,.016,'brass','Y',8)
            if j<6:
                box(x+.066,-.362,z+.034*(-1 if j%2 else 1),.143,.012,.019,'copper')
        for y in [-.27,.25]:box(.488,y,z,.028,.051,.143,'steel')
        box(0,.31,z,.928,.044,.168,'alloy')
        vent(0,.332,z,.845,.119,5)
    box(0,0,1.818,.945,.764,.213,'frame')
    controls(-.216,-.388,1.824,.302,.167)
    for i in range(4):
        box(.125+i*.073,-.397,1.812,.049,.033,.106,'alloy')
        box(.125+i*.073,-.421,1.835,.045,.028,.035,'return')
    for a in (-1,1):box(.474*a,.341,.988,.053,.044,1.66,'copper')

registry.update(transformer_substation=transformer,generation_backup=generator,
                metering_acoustics=meter,enclosure_floor=enclosure,network_switch=switch,
                power_distribution=distribution,cooling_manifold=manifold,battery_storage=batteries)
