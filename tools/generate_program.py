"""Regenerates data/program.json. Run: python3 tools/generate_program.py
Edit START (week 1 Monday) and TOTAL to move the schedule."""
import json, os, datetime as dt
START = dt.date(2027,1,4)   # Monday
TOTAL = 72                  # week 72 = trek week (starts May 15, 2028)
DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]

def r5(x): return int(round(x/5.0)*5)
def r25(x): return int(round(x/25.0)*25)
def lerp(a,b,t): return a+(b-a)*t

def phase_of(w):
    if w<=26: return "P1"
    if w<=52: return "P2"
    if w<=65: return "P3"
    if w<=69: return "P4"
    if w<=71: return "TAPER"
    return "TREK"

def target_bw(w):
    if w<=26: return round(lerp(156,172,(w-1)/25),1)
    if w<=52: return round(lerp(172,185,(w-26)/26),1)
    return 185.0

def surplus(w):
    if w<=13: s=400
    elif w<=26: s=350
    elif w<=44: s=250
    elif w<=52: s=200
    elif w<=69: s=100
    else: s=0
    if w<=69 and w%4==0: s=max(0,s-100)
    return s

MULT = {"rest":14.5,"strength":16.0,"z2":16.5,"ruck_short":17.5,"ruck_long":20.0}

def nutrition(w):
    bw = target_bw(w); s = surplus(w)
    out = {}
    for dtp,m in MULT.items():
        kcal = r25(bw*m + s)
        p = round(0.9*bw); f = round(0.4*bw)
        c = round((kcal-4*p-9*f)/4)
        out[dtp] = {"kcal":kcal,"protein_g":p,"carbs_g":c,"fat_g":f}
    return {"surplus_kcal":s,"day_types":out}

# ---------- Session templates (strength) ----------
# Strength is Monday, Wednesday and Friday only, 45 minutes maximum.
# Exercises marked A1/A2, B1/B2 are supersets: A1 has no rest, A2 carries the rest.
def ex(id,name,sets,reps,rest,tempo="2-0-1",note="",ss=""):
    return {"exercise_id":id,"name":name,"sets":sets,"reps":reps,"rest_s":rest,"tempo":tempo,"notes":note,"ss":ss}

STRENGTH = {
 "S_FULL_A_H":{"name":"Mon: squat and pull, hypertrophy","phase":"P1","warmup":"5 min bike, hip and ankle mobility, 2 ramp-up squat sets","blocks":[
   ex("bsquat","Back squat",4,"6–8",0,ss="A1"),
   ex("wpullup","Weighted pull-up or lat pulldown",4,"6–8",120,ss="A2"),
   ex("rdl","Romanian deadlift",3,"8–10",0,ss="B1"),
   ex("incdb","Incline dumbbell press",3,"8–10",90,ss="B2"),
   ex("scalf","Standing calf raise",3,"12–15",0,"3-1-1",ss="C1"),
   ex("csrow","Chest-supported row",3,"10–12",60,ss="C2"),
   ex("cablecrunch","Cable crunch or hanging knee raise",3,"10–15",45,ss="D")]},
 "S_FULL_B_H":{"name":"Wed: push and pull, hypertrophy","phase":"P1","warmup":"5 min bike, band pull-aparts, 2 ramp-up bench sets","blocks":[
   ex("bench","Barbell bench press",4,"6–8",0,ss="A1"),
   ex("cablerow","Seated cable row",4,"8–10",120,ss="A2"),
   ex("ohp","Standing overhead press",3,"8–10",0,ss="B1"),
   ex("chin","Chin-up or neutral-grip pulldown",3,"8–10",75,ss="B2"),
   ex("bss","Bulgarian split squat",3,"8–10 per leg",0,ss="C1"),
   ex("facepull","Face pull",3,"15",45,ss="C2"),
   ex("latraise","Dumbbell lateral raise",2,"12–15",0,ss="D1"),
   ex("ss_arms","Cable curl and triceps pushdown",2,"10–12",45,ss="D2")]},
 "S_FULL_C_H":{"name":"Fri: hinge and legs, hypertrophy","phase":"P1","warmup":"5 min bike, glute activation, 2 ramp-up pulls","blocks":[
   ex("trapdl","Trap bar deadlift",4,"5–6",0,ss="A1"),
   ex("pushup","Push-up (weighted if easy)",4,"10–15",120,ss="A2"),
   ex("legpress","Leg press or front squat",3,"8–10",0,ss="B1"),
   ex("dbrow","Single-arm dumbbell row",3,"10 per side",90,ss="B2"),
   ex("hipthrust","Barbell hip thrust",3,"8–10",0,ss="C1"),
   ex("latraise","Dumbbell lateral raise",3,"12–15",45,ss="C2"),
   ex("seatcalf","Seated calf raise",2,"12–15",0,"3-1-1",ss="D1"),
   ex("pallof","Pallof press",2,"10 per side",30,ss="D2")]},
 "S_LOWER_A_S":{"name":"Mon: heavy squat and pull","phase":"P2","warmup":"5 min bike, mobility, 3 ramp-up squat sets","blocks":[
   ex("bsquat","Back squat",4,"4–6",0,ss="A1"),
   ex("wpullup","Weighted pull-up",4,"5–6",120,ss="A2"),
   ex("boxstep","Loaded high step-up (knee height box)",3,"8 per leg",0,"2-0-1","Dumbbells or weighted vest; no push-off from trail leg",ss="B1"),
   ex("slcalf","Single-leg calf raise",3,"12–15 per leg",60,"3-1-1",ss="B2"),
   ex("nordic","Nordic hamstring curl or leg curl",3,"6–8",0,"4-0-1",ss="C1"),
   ex("wplank","Weighted plank",3,"45 s",60,ss="C2")]},
 "S_UPPER_S":{"name":"Wed: upper strength and carries","phase":"P2","warmup":"5 min bike, band work, 3 ramp-up bench sets","blocks":[
   ex("bench","Barbell bench press",4,"5–6",0,ss="A1"),
   ex("bbrow","Barbell or chest-supported row",4,"6–8",120,ss="A2"),
   ex("ohp","Standing overhead press",3,"6–8",0,ss="B1"),
   ex("wchin","Weighted chin-up or pulldown",3,"6–8",90,ss="B2"),
   ex("farmer","Farmer carry",3,"40 m heavy",0,"n/a","Grip and upper-back endurance for pack carrying",ss="C1"),
   ex("facepull","Face pull",3,"15",60,ss="C2")]},
 "S_LOWER_B_E":{"name":"Fri: hinge and eccentrics (downhill durability)","phase":"P2","warmup":"5 min bike, mobility, 2 ramp-up pulls","blocks":[
   ex("trapdl","Trap bar deadlift",4,"4–5",0,ss="A1"),
   ex("tibraise","Tibialis raise",4,"15–20",120,ss="A2"),
   ex("ecc_split","Split squat, 4-second lowering",3,"8 per leg",0,"4-0-1",ss="B1"),
   ex("hipthrust","Barbell hip thrust",3,"8",75,ss="B2"),
   ex("stepdown","Slow step-down from box (eccentric)",3,"10 per leg",0,"5-0-1","Mimics descending Kilimanjaro scree and steps",ss="C1"),
   ex("deadbug","Dead bug",3,"10 per side",45,ss="C2")]},
 "S_LOWER_M":{"name":"Mon: lower, maintenance and muscular endurance","phase":"P3","warmup":"5 min bike, mobility, 2 ramp-up sets","blocks":[
   ex("bsquat","Back squat",3,"8",0,ss="A1"),
   ex("pullup","Pull-up",3,"8–10",120,ss="A2"),
   ex("packstep","Pack-loaded step-up (20 lb pack plus dumbbells)",3,"12–15 per leg",0,ss="B1"),
   ex("slcalf","Single-leg calf raise",3,"15–20 per leg",60,"3-1-1",ss="B2"),
   ex("rdl","Romanian deadlift",3,"8–10",0,ss="C1"),
   ex("sideplank","Side plank",3,"45 s per side",60,ss="C2")]},
 "S_UPPER_M":{"name":"Wed: upper, maintenance and muscular endurance","phase":"P3","warmup":"5 min bike, band work","blocks":[
   ex("pushup_or_bench","Bench press or weighted push-up",3,"8–10",0,ss="A1"),
   ex("cablerow","Cable row",3,"12",90,ss="A2"),
   ex("dbpress","Dumbbell shoulder press",3,"10",0,ss="B1"),
   ex("facepull","Face pull",3,"15",75,ss="B2"),
   ex("farmer","Farmer carry",3,"60 m",0,ss="C1"),
   ex("deadbug","Dead bug",3,"10 per side",60,ss="C2")]},
 "S_FULL_M":{"name":"Full body: maintenance","phase":"P3","warmup":"5 min bike, mobility","blocks":[
   ex("bsquat","Back squat",2,"6",0,"2-0-1","Stop 3 reps short of failure",ss="A1"),
   ex("pullup","Pull-up",2,"8",120,ss="A2"),
   ex("bench","Bench press",2,"6",0,ss="B1"),
   ex("rdl","Romanian deadlift",2,"8",90,ss="B2"),
   ex("packstep","Pack-loaded step-up",2,"12 per leg",60,ss="C")]},
 "S_FULL_LIGHT":{"name":"Full body: light primer","phase":"TAPER","warmup":"5 min easy bike","blocks":[
   ex("bsquat","Goblet or light back squat",2,"8",0,"2-0-1","Easy; leave 5 reps in reserve",ss="A1"),
   ex("pushup","Push-up",2,"10",60,ss="A2"),
   ex("pullup","Pull-up or band row",2,"6–8",0,ss="B1"),
   ex("glute","Glute bridge",2,"12",45,ss="B2")]},
}

def est_minutes(blocks, extra=1):
    """Estimated session length in minutes, including the extra set added on pair A in week 3 of a block."""
    sec=300  # warm-up
    i=0
    while i<len(blocks):
        b=blocks[i]
        paired = i+1<len(blocks) and b["rest_s"]==0 and blocks[i+1]["ss"][:1]==b["ss"][:1] and blocks[i+1]["ss"]!=b["ss"]
        add = extra if i<2 else 0
        if paired:
            n=b["sets"]+add
            sec+=n*(40+40+blocks[i+1]["rest_s"])+60
            i+=2
        else:
            n=b["sets"]+(add if i<2 else 0)
            sec+=n*(40+b["rest_s"])+30
            i+=1
    return sec/60.0

for _k,_t in STRENGTH.items():
    _m=est_minutes(_t["blocks"])
    assert _m<=45, (_k,_m)
    _t["duration_min"]=int(-(-_m//5)*5)

# ---------- Travel templates ----------
TRAVEL = {
 "T_LOWER":{"name":"Travel lower (room, no equipment)","duration_min":45,"equipment":"Backpack loaded with water bottles or books, chair or bed edge","blocks":[
   ex("t_split","Rear-foot-elevated split squat (loaded pack)",4,"10–15 per leg",60,"3-1-1","Rear foot on chair or bed; add pack weight when 15 reps are easy"),
   ex("t_slrdl","Single-leg Romanian deadlift (loaded pack)",3,"10 per leg",60,"3-1-1"),
   ex("t_stepup","Loaded step-up on chair or bed edge",3,"12 per leg",60,"2-0-1","Use a sturdy chair; keep working leg doing the lift"),
   ex("t_bridge","Single-leg glute bridge, foot elevated",3,"12–15 per leg",45,"2-2-1"),
   ex("t_calf","Single-leg calf raise off stair or book edge",4,"15–20 per leg",45,"3-1-1"),
   ex("t_wallsit","Wall sit",3,"60–90 s",45),
   ex("t_tib","Tibialis raise (back against wall)",3,"20",30),
   ex("t_deadbug","Dead bug",3,"10 per side",30),
   ex("t_sideplank","Side plank",3,"40 s per side",30)],
  "optional":"Nordic hamstring negatives, 3 x 5, only with a secure anchor (heavy furniture or a partner)"},
 "T_UPPER":{"name":"Travel upper (room, no equipment)","duration_min":40,"equipment":"Backpack, sturdy table (optional), towel","blocks":[
   ex("t_pushup","Feet-elevated push-up, 3-second lowering",4,"AMRAP minus 2",75,"3-0-1"),
   ex("t_pike","Pike push-up (feet elevated)",3,"8–12",75),
   ex("t_row","Inverted row under sturdy table, or loaded-pack bent-over row",4,"10–15",75,"2-1-1","Check table stability first"),
   ex("t_archer","Archer or diamond push-up",3,"8 per side",60),
   ex("t_dip","Chair dip",3,"12",60,"2-0-1","Stop if shoulders complain"),
   ex("t_prone","Prone Y-T-W raises on floor",3,"10 each",30),
   ex("t_hollow","Hollow hold",3,"30 s",30),
   ex("t_carry","Suitcase or pack carry in hallway",3,"60 s per side",45)]},
 "T_FULL_20":{"name":"Travel minimum dose (20 min)","duration_min":20,"equipment":"None; backpack optional","blocks":[
   {"exercise_id":"t_circuit","name":"3 rounds, no rest between moves, 90 s between rounds","sets":3,"reps":"10 split squats per leg, 10 push-ups, 10 single-leg RDL per leg, 8 pike push-ups, 30 s plank","rest_s":90,"tempo":"3-0-1","notes":"Use when jet-lagged, short on time, or after a long travel day"}]},
 "T_BIKE_Z2":{"name":"Hotel bike: zone 2","equipment":"Hotel gym bike","params":"Cadence 85–95 rpm, stay in zone 2 by heart rate or nasal breathing. Add 5 min easy warm-up and cool-down. If the bike has no power or heart rate, hold RPE 3–4 and talk-test pace."},
 "T_BIKE_CLIMB":{"name":"Hotel bike: climb simulation","equipment":"Hotel gym bike","params":"10 min warm-up, then 4–6 x 8 min seated at 55–65 rpm on high resistance (RPE 5–6, upper zone 2 to low zone 3), 3 min easy between. 10 min cool-down. Replaces the ruck for leg endurance and low-cadence force."},
 "T_BIKE_LONG":{"name":"Hotel bike: long endurance","equipment":"Hotel gym bike","params":"Zone 2 for the full duration, split into two sittings if the saddle is a problem. Eat 40–60 g carbs per hour to practice trek fueling. Finish with 3 rounds of 12 loaded step-ups per leg on a chair."},
 "REST":{"name":"Rest or mobility","equipment":"None","params":"Walk 20–30 min, 10 min hip and ankle mobility."},
}

# ---------- Week builder ----------
# Fixed weekly template: Mon/Wed/Fri strength (45 min max), Tue/Thu zone 2 for 30 min,
# Sat ruck, Sun rest. SweatHouz contrast sessions are an optional daily log in the app.
def z2(minutes, label="Zone 2 cardio (bike, incline walk or row)"):
    return {"type":"z2","label":label,"duration_min":r5(minutes)}
def ruck(minutes, load, terrain, rate, label="Saturday ruck"):
    return {"type":"ruck","label":label,"duration_min":r5(minutes),"load_lb":round(load),"terrain":terrain,"vert_ft_target":int(round(minutes/60*rate/100.0)*100)}
def strength(sid): return {"type":"strength","session_id":sid}
def rest(note="Day of rest. Walk and stretch if you like."): return {"type":"rest","note":note}

TRAVEL_MAP={"S_FULL_A_H":"T_LOWER","S_FULL_B_H":"T_UPPER","S_FULL_C_H":"T_LOWER","S_LOWER_A_S":"T_LOWER","S_UPPER_S":"T_UPPER",
            "S_LOWER_B_E":"T_LOWER","S_LOWER_M":"T_LOWER","S_UPPER_M":"T_UPPER","S_FULL_M":"T_FULL_20","S_FULL_LIGHT":"T_FULL_20"}

def build_week(w):
    ph = phase_of(w); deload = (w<=69 and w%4==0); d = 0.7 if deload else 1.0
    t1 = (w-1)/25.0; t2 = (w-27)/25.0; t3 = (w-53)/12.0
    if ph=="P1":
        P = {"Mon":strength("S_FULL_A_H"),"Tue":z2(30),"Wed":strength("S_FULL_B_H"),"Thu":z2(30),"Fri":strength("S_FULL_C_H"),
             "Sat":ruck((60+30*t1)*d,10+5*t1,"Easy terrain or 5% incline",400),"Sun":rest()}
    elif ph=="P2":
        P = {"Mon":strength("S_LOWER_A_S"),"Tue":z2(30),"Wed":strength("S_UPPER_S"),"Thu":z2(30),"Fri":strength("S_LOWER_B_E"),
             "Sat":ruck((100+110*t2)*d,15+5*t2,"Hills or 10–15% incline treadmill",600,"Long ruck"),"Sun":rest()}
    elif ph=="P3":
        P = {"Mon":strength("S_LOWER_M"),"Tue":z2(30),"Wed":strength("S_UPPER_M"),"Thu":z2(30),"Fri":strength("S_FULL_M"),
             "Sat":ruck((240+120*t3)*d,20+2*t3,"Hills, trail with sustained climbs",800,"Long ruck"),"Sun":rest()}
    elif ph=="P4":
        sat = {66:360,67:390,68:300,69:330}[w]
        P = {"Mon":strength("S_FULL_M"),"Tue":z2(30),"Wed":rest("Rest day."),"Thu":z2(30),"Fri":strength("S_FULL_LIGHT"),
             "Sat":ruck(sat,22,"Biggest vertical available; full trek kit",1000,"Peak ruck"),"Sun":rest()}
    elif ph=="TAPER":
        if w==70:
            P = {"Mon":strength("S_FULL_LIGHT"),"Tue":z2(30),"Wed":rest("Rest day."),"Thu":z2(20),"Fri":rest("Rest day."),
                 "Sat":ruck(90,18,"Easy hills, trek pace",600,"Final ruck"),"Sun":rest()}
        else:
            P = {"Mon":strength("S_FULL_LIGHT"),"Tue":z2(20),"Wed":rest("Rest day."),"Thu":z2(20),"Fri":rest("Rest day. Pack bags, confirm medications."),
                 "Sat":ruck(30,10,"Easy shakeout",300,"Shakeout"),"Sun":rest("Rest and travel prep. Sleep 8+ hours.")}
    else:
        P = {d_:rest("Trek week: see trek module") for d_ in DAYS}
    days=[]
    n = nutrition(w)
    for dn in DAYS:
        s = P[dn]; item = {"day":dn}; item.update(s)
        if s["type"]=="strength": dtp="strength"
        elif s["type"]=="z2": dtp="z2"
        elif s["type"]=="ruck": dtp = "ruck_long" if s["duration_min"]>=150 else "ruck_short"
        else: dtp="rest"
        item["nutrition_day_type"]=dtp
        if s["type"]=="strength":
            item["travel_alternative"]={"session_id":TRAVEL_MAP[s["session_id"]]}
        elif s["type"]=="z2":
            item["travel_alternative"]={"session_id":"T_BIKE_Z2","duration_min":s["duration_min"]}
        elif s["type"]=="ruck":
            m=s["duration_min"]
            if m>=150: item["travel_alternative"]={"session_id":"T_BIKE_LONG","duration_min":min(180,r5(m*0.6)),"finisher":"3 x 12 loaded step-ups per leg"}
            else: item["travel_alternative"]={"session_id":"T_BIKE_CLIMB","duration_min":r5(m*0.9)}
        else: item["travel_alternative"]={"session_id":"REST"}
        days.append(item)
    meso = ((w-1)%4)+1 if w<=69 else None
    rir = {1:3,2:2,3:1,4:4}[meso] if meso else None
    vol = {1:1.0,2:1.0,3:1.1,4:0.6}[meso] if meso else None
    E = {1:["Baseline labs (CBC, ferritin, vitamin D, thyroid, metabolic panel)","Baseline strength tests and body measurements","Doctor check-in after illness"],
         2:["Set zone 2 heart rate range with a talk test"],
         13:["Checkpoint 1"],26:["Checkpoint 2","Repeat labs"],39:["Checkpoint 3","Start wearing trek boots on all rucks"],
         52:["Checkpoint 4","Book travel clinic visit (vaccines, malaria prophylaxis, altitude medication discussion)"],
         53:["Boots fully broken in","Full gear list bought"],
         56:["Altitude medication decision with doctor"],
         60:["Repeat labs (ferritin and hemoglobin)"],
         62:["Overnight pack test with full trek kit"],
         65:["Checkpoint 5","Altitude trip window opens (10,000–14,000 ft, 3–5 nights)"],
         66:["Gear dress rehearsal on long ruck"],67:["Altitude trip window closes"],
         70:["Taper starts: volume down 40–50%"],71:["Pack bags, confirm medications, sleep 8+ h"],
         72:["Trek week"]}
    return {"week":w,"start_date":(START+dt.timedelta(weeks=w-1)).isoformat(),
            "phase":ph,"mesocycle_week":meso,"is_deload":deload,"rir_target":rir,
            "strength_volume_modifier":vol,"target_bodyweight_lb":target_bw(w),
            "events":E.get(w,[]),"nutrition":n,"days":days}

weeks=[build_week(w) for w in range(1,TOTAL+1)]

data = {
 "meta":{"name":"Kilimanjaro 2028: strength, endurance and capacity program",
  "version":"1.0","start_date":START.isoformat(),"trek_start_date":(START+dt.timedelta(weeks=71)).isoformat(),
  "total_weeks":TOTAL,"units":"lb, ft, minutes, kcal, grams",
  "assumptions":["Climber is male, 6 ft, 156 lb at start, 13.5% body fat, 134.9 lb fat-free weight","Goal: 185 lb by week 52, held through trek","Trek start date is a placeholder; edit trek_start_date and shift weeks 53–72 if the real date differs","Weekly template: Mon/Wed/Fri strength (45 min max), Tue/Thu zone 2 for 30 min, Sat ruck, Sun rest. SweatHouz contrast therapy (1 hr) is an optional daily log","Porters carry main luggage; training pack load tops out at 20–22 lb","Recommended route is 8 days (Lemosho or Machame) for acclimatization"],
  "settings_user_must_enter":{"hr_max":None,"zone2_hr_range":None,"zone2_note":"Roughly 60–70% of max heart rate, or the fastest pace where you can still hold a full conversation and breathe through your nose"}},
 "phases":[
  {"id":"P1","name":"Phase 1: rebuild and hypertrophy","weeks":"1–26","dates":"Jan 4–Jul 4, 2027","goal":"Regain 156 to 172 lb, add lean mass, build the Saturday ruck from 60 to 90 minutes","weekly_structure":"Mon/Wed/Fri strength (45 min max), Tue/Thu zone 2 (30 min), Sat ruck, Sun rest"},
  {"id":"P2","name":"Phase 2: strength and aerobic build","weeks":"27–52","dates":"Jul 5, 2027–Jan 2, 2028","goal":"Reach 185 lb, heavy strength, build the long Saturday ruck","weekly_structure":"Mon/Wed/Fri strength (45 min max), Tue/Thu zone 2 (30 min), Sat long ruck, Sun rest"},
  {"id":"P3","name":"Phase 3: trek-specific","weeks":"53–65","dates":"Jan 3–Apr 2, 2028","goal":"Hold weight, muscular endurance, 4–6 hour Saturday rucks, overnight pack test","weekly_structure":"Mon/Wed/Fri lower-volume strength, Tue/Thu zone 2 (30 min), Sat long ruck, Sun rest"},
  {"id":"P4","name":"Phase 4: peak","weeks":"66–69","dates":"Apr 3–Apr 30, 2028","goal":"Biggest Saturday rucks, trek kit rehearsal, altitude exposure","weekly_structure":"Mon and Fri light strength, Tue/Thu zone 2 (30 min), Sat peak ruck, Sun rest"},
  {"id":"TAPER","name":"Taper","weeks":"70–71","dates":"May 1–May 14, 2028","goal":"Cut volume 40–50%, arrive fresh and well fed"},
  {"id":"TREK","name":"Trek","weeks":"72","dates":"May 15, 2028","goal":"Summit safely"}],
 "progression_rules":{
  "mesocycle":"4-week blocks: week 1 at 3 reps in reserve, week 2 at 2, week 3 at 1 (add 1 set to first two exercises), week 4 deload at 60% of sets and 4 reps in reserve",
  "load":"Double progression: when you hit the top of the rep range on all sets at target reps in reserve, add 5 lb upper body or 10 lb lower body next session",
  "cardio":"Add no more than 10% duration per week; deload weeks run at 70% duration",
  "autoregulation":"If resting heart rate is 7+ bpm above baseline or sleep is under 6 hours two nights running, cut sets 30% and swap intervals or long sessions for zone 2",
  "ruck_load":"Raise pack weight only after the current weight feels easy at the planned duration; never add weight and duration in the same week"},
 "strength_session_templates":STRENGTH,
 "travel_module":{
  "setup":"Hotel gym with stationary bikes only, plus hotel room bodyweight work",
  "templates":TRAVEL,
  "rules":[
   "Trips of 1–3 days: swap each planned session using its travel_alternative field, and keep the weekly frequency",
   "Trips of 4–7 days: keep 2 strength sessions (T_LOWER and T_UPPER), 2–3 bike zone 2 sessions, 1 climb-simulation bike session, and 1 long bike session",
   "Trips of 8+ days: add pack load to bodyweight work progressively (water bottles, books) and add reps or slow the lowering tempo each week",
   "Never skip entirely: the minimum dose is T_FULL_20 plus a 30 min zone 2 bike",
   "Re-entry: first gym session after a trip at 90% of last working loads, no maximal testing for 7 days",
   "Jet lag: do zone 2 bike in morning light on arrival day, keep strength for afternoon or evening",
   "Progress bodyweight work by tempo (3–5 s lowering), range of motion, pauses, single-leg variations and added pack weight"],
  "travel_nutrition":[
   "Keep the same kcal and protein targets as the planned day type",
   "Anchor 3–4 meals with 40–50 g protein: hotel eggs, Greek yogurt, oats, grilled meats, fish",
   "Pack protein powder, creatine, bars, nuts and jerky so a missed meal does not cost the day",
   "Skip daily weigh-ins away from your home scale; use waist measurement and performance instead",
   "Drink 3+ L of water per day; flights and hotel air dehydrate"]},
 "nutrition_model":{
  "method":"Day-type targets are precomputed in each week. Maintenance is estimated from target bodyweight times a multiplier, then a phase surplus is added.",
  "multipliers_kcal_per_lb":MULT,
  "surplus_by_phase":{"weeks_1_13":400,"weeks_14_26":350,"weeks_27_44":250,"weeks_45_52":200,"weeks_53_69":100,"taper_and_trek":0,"deload_weeks":"Subtract 100"},
  "protein_g_per_lb_bw":0.9,"fat_g_per_lb_bw":0.4,"carbs":"Remainder of calories",
  "weekly_adjustment":"Compare the 2-week average weight to target. If the average is 0.5+ lb behind plan, add 150 kcal on training days. If 1+ lb ahead, remove 150 kcal. If waist rises more than 1 in per 10 lb gained, reduce surplus by 100.",
  "intra_training":{"under_90_min":"Water and electrolytes","90_min_plus":"40–60 g carbs per hour, rising to 60–90 g per hour in the final 10 weeks; 500–700 mg sodium and 400–700 ml fluid per hour","note":"Practice trek foods on every ruck over 2 hours"},
  "meal_timing":"20–30 g carbs and 30–40 g protein within 2 hours after training; 40–50 g protein per meal across 4 meals",
  "supplements":["Creatine monohydrate 3–5 g daily (expect 1–2 lb water weight)","Vitamin D and iron only if labs show a need","Caffeine 3 mg per kg before key sessions, if tolerated","Electrolyte tablets for long sessions"],
  "trek_phase":{"daily_kcal":"3,500–4,000","carbs_pct":"55–65","fluids_l":"3–4 per day","notes":["Appetite drops at altitude; eat on a schedule, not by hunger","Carry salty and sweet snacks","Altitude medication only per your doctor"]}},
 "checkpoints":[
  {"week":13,"label":"Checkpoint 1","weight_lb":round(target_bw(13),1),"strength":"Squat 5RM at 1.0x bodyweight, strict pull-ups x 8, loaded step-up 12 per leg","aerobic":"75 min ruck at 12 lb without stopping; resting heart rate trending down"},
  {"week":26,"label":"Checkpoint 2","weight_lb":172.0,"strength":"Squat 5RM at 1.25x bodyweight, trap bar deadlift 5RM at 1.5x, bench 5RM at 0.9x, pull-ups x 10","aerobic":"90 min ruck at 15 lb on hills or 12% incline"},
  {"week":39,"label":"Checkpoint 3","weight_lb":round(target_bw(39),1),"strength":"Squat 5RM at 1.35x bodyweight, deadlift 5RM at 1.7x","aerobic":"2.5 h ruck at 18 lb"},
  {"week":52,"label":"Checkpoint 4","weight_lb":185.0,"strength":"Squat 5RM at 1.4–1.5x bodyweight, trap bar deadlift 5RM at 1.8x, bench 5RM at 1.0x, pull-ups x 12, loaded step-up (20% bodyweight) x 12 per leg","aerobic":"3.5 h ruck at 20 lb; VO2 max flat or rising"},
  {"week":65,"label":"Checkpoint 5","weight_lb":185.0,"strength":"Hold week 52 numbers","aerobic":"6 h ruck at 22 lb, finishing strong and eating on schedule"}],
 "checkpoint_note":"Strength and aerobic targets are projections; retest at week 2 and scale targets to your actual baselines.",
 "tracker_schema":{
  "daily_log":["date","session_completed","sweathouz_session","traveling","notes"],
  "strength_set_log":["date","exercise_id","set_number","load_lb","reps","reps_in_reserve"],
  "cardio_log":["date","type","duration_min","avg_hr","pack_load_lb","vert_ft","carbs_g_per_hr"],
  "weekly_checkin":["weight_lb","waist_in","body_fat_pct","vo2_max","resting_hr","hrv_ms","avg_sleep_score","avg_stress_score"],
  "alerts":["Weight 2-week average off plan by 1+ lb","Waist up more than 1 in per 10 lb gained","Resting HR up 7+ bpm for 3 days","Two missed key sessions in a week"]},
 "weeks":weeks}

OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","data","program.json")
json.dump(data,open(OUT,"w"),indent=1,ensure_ascii=False)
