// Each view has its own unit and an explicit zero-based scale. The last series
// is highlighted for comparison even when it loses.
const figures = {
  alignment: {
    label: "Agreement with fresh endings",
    views: [["Qwen · 30 projects",1,"",[["6 full runs",0.725],["14 + 2",0.919]],""]]
  },
  restore: {
    label: "Solves in ten attempts",
    views: [["No undo notice",10,"",[["Continue",1],["Rewind",3]],""]]
  },
  witness: {
    label: "Confirmed tests on 80 working patches",
    views: [
      ["1 try", 80, "", [["Base",23],["Witness",34]], "11 more patches got a confirmed test on the first try."],
      ["2 tries", 80, "", [["Base",34],["Witness",43]], "Witness in two tries beat Base in three."],
      ["3 tries", 80, "", [["Base",36],["Witness",46]], "10 more confirmed tests, using 24.6% fewer output tokens."]
    ], initial: 2
  },
  recipe: {
    label: "What changed on the validation set?",
    views: [
      ["Exact · 900 attempts", 40, "%", [["Base",25.11],["SFT",25.11],["Binary GRPO",30],["Standard GRPO",33.22],["Broad weighting",31],["Targeted only",34.67],["Witness",34.56]], "Here, adding the catch bonus to targeted weighting made little difference."],
      ["Catches · 450 attempts", 20, "%", [["Binary GRPO",14.67],["Standard GRPO",14],["Broad weighting",14],["Targeted only",16.44],["Witness",16.22],["Second round",15.11]], "The second training round gained three Exact matches overall but lost five catches."]
    ]
  },
  training: {
    label: "Three ways to evaluate the same Qwen checkpoints",
    views: [
      ["Training prompt",100,"%",[["Base",42.35],["Own endings",46.87],["Shared grades",43.89]],"Later requests passed with saved endings. Shared trails own by 2.98 percentage points."],
      ["Alternate prompt",100,"%",[["Own endings",44.79],["Shared grades",44.54]],"Later requests passed in the original replay. The 0.25-point gap was inconclusive."],
      ["Full projects",648,"",[["Own endings",73],["Shared grades",77]],"Complete six-request solves out of 648 attempts per method. Four extra solves are within the uncertainty."]
    ]
  },
  credit: {
    label: "What changes when I skip groups or share grades?",
    views: [
      ["Gradient direction",1,"",[["Own",0.419],["Own on kept groups",0.662],["Two shared",0.644],["Four shared",0.742]],"Cosine with a reference gradient, stacking all projects. A score of 1 means the directions agree exactly."],
      ["Weights per million tokens",5,"",[["Own",1.40],["Two shared",4.02],["Four shared",3.07]],"A separate replay on gpt-oss. Total alignment of the training weights divided by total generation tokens, scaled to a million tokens. This does not measure learning speed."]
    ]
  },
  cost: {
    label: "Which work did we actually save?",
    views: [
      ["Generate",60," s",[["Six full runs",38.71],["14 + 2",25.45]],"Median H200 generation time on one batch of eight synthetic projects, with output lengths fixed."],
      ["Update",90," s",[["Full backward",81.27],["Skip zero weights",52.35]],"First cached H200 replay of three updates. All saved gradient, optimizer and parameter checks matched."],
      ["Grade",150," s",[["All follow-ups",134.59],["Skip all-fail groups",86.10]],"Local grading of nine archived batches. The same 144 training weights and 72 solve decisions were recovered."]
    ]
  },
  stalls: {
    label: "Solve rate from the same stalled checkpoints",
    views: [
      ["DeepSeek Flash",60,"%",[["Continue",46.6],["Restore files",41.4],["Clear chat",37.9],["Short history",37.9],["Remove reasoning",20.7]],"29 stalls. The last two conditions use a structured extract of the chat, with or without reasoning."],
      ["GPT-6 Luna",60,"%",[["Continue",15.8],["Restore files",15.8],["Clear chat",10.5],["Short history",15.8],["Remove reasoning",10.5]],"19 different stalls. Compare interventions within this model. The two models saw different sets of states."]
    ]
  },
  auditor: {
    label: "Did a fresh reviewer help the stuck agent?",
    views: [
      ["Two stuck states",100,"%",[["Continue · 0/6",0],["Fresh audit · 5/6",83.3]],"With the same audit prompt in the original conversation, the agent solved 0/6."],
      ["Two poor reports",100,"%",[["Continue · 2/5",40],["Fresh audit · 0/6",0]],"Here the auditor missed the bug or raised false alarms. The two sets of states were too small to predict success on a new task."]
    ]
  },
  rewind: {
    label: "Same task, two checkpoints",
    views: [
      ["Without notice",10,"",[["Continue at 20",1],["Return to 17",3]],"Solves in ten attempts per arm. Files being graded were identical at steps 17 and 20."],
      ["With notice",10,"",[["Continue at 20",4],["Return to 17",5]],"In a separate follow-up both groups saw the same undo message, even at step 20 where nothing was undone."]
    ]
  },
  search: {
    label: "Where did the final score come from?",
    views: [
      ["Frozen",50,"",[["Greedy",34.8],["Retest",33.7]],"Same sequence of proposals. Every extra check costs a chance to see another edit."],
      ["Live",50,"",[["Greedy",34.8],["Retest",40.3]],"Mean final score across four tasks. The agent could change its next proposal."],
      ["By task",60,"",[["Telemetry",39.7,39.8],["AHC014",36.9,37.7],["VLIW v7",44.8,46.4],["VLIW stock",17.8,37.2]],"Black is greedy, orange is retesting. VLIW stock accounts for 19.4 of the 21.9 summed points of improvement."]
    ]
  },
  slots: {
    label: "How much of the 24-evaluation budget went to new proposals?",
    views: [
      ["Greedy",24,"",[["New proposals",24],["Retests",0]],"One new proposal per slot."],
      ["Retest wins",24,"",[["New proposals",15.8],["Retests",8.2]],"Mean of 12 live runs. Orange shows the share spent checking a result. The order is illustrative."]
    ], initial: 1
  },
  discovery: {
    label: "Best proposal vs. final choice",
    views: [
      ["Greedy",50,"",[["Best seen",38.1],["Kept",34.8]],"3.3 points left on the table."],
      ["Retest",50,"",[["Best seen",42.4],["Kept",40.3]],"2.1 points left on the table. Retesting runs also found better candidates on average."],
      ["Clean scores",50,"",[["Best seen",46.9],["Kept",46.9]],"The agent always kept the true best proposal it had seen."]
    ]
  },
  pilot: {
    label: "If I draw four of eight answers, how often do I see both outcomes?",
    views: [1,2,3,4].map(k => {
      // All 70 unordered four-of-eight subsets, with k successful answers.
      const choose4 = n => n*(n-1)*(n-2)*(n-3)/24;
      const mixed = 70 - choose4(k) - choose4(8-k);
      return [k+" of 8 pass",70,"",[["Mixed pilots",mixed],["Tied pilots",70-mixed]],
        "Of 70 possible draws, "+mixed+" reveal a difference. Weight a completed update by 70/"+mixed+" ≈ "+(70/mixed).toFixed(2)+"×."];
    })
  },
  budget: {
    label: "Which strategy won at a fixed budget?",
    views: [
      ["Training schedules",20,"%",[["Always eight",13.27],["Uncorrected",14.20],["Corrected",14.85],["Always four",15.33]],"The correction beat eight. A simpler group of four had the highest point estimate."],
      ["Verification replay",60,"%",[["One check of 8",39.62],["Two checks of 7",48.22]],"A different experiment on archived R2E candidates, assuming a check costs as much as a new candidate."]
    ]
  }
};

export function chart(key, mini=false) {
  const f=figures[key];
  if (!f) throw Error("Unknown chart "+key);
  const active=f.initial ?? 0;
  const buttons=f.views.map(([name],i)=>`<button type="button" aria-pressed="${i===active}">${name}</button>`).join("");
  const panels=f.views.map(([name,max,unit,series,note],i)=>{
    if (mini && i!==active) return "";
    const bars=series.map(([label,...values],j)=>{
      const lines=values.map((v,k)=>{
        if (!Number.isFinite(v)||v<0||v>max) throw Error("Invalid chart value "+key);
        const accent=values.length>1?k>0:j===series.length-1;
        return `<span class="bar-pair"><span class="track"><i class="${accent?"accent":""}" style="width:${100*v/max}%"></i></span><b>${v}${unit}</b></span>`;
      }).join("");
      return `<div class="bar-row"><span>${label}</span><div>${lines}</div></div>`;
    }).join("");
    let graphic=bars;
    if (!mini && (key==="witness" || key==="rewind" || key==="pilot")) {
      const cols = max===80?20:max===70?14:10;
      graphic='<div class="counts" style="--cols:'+cols+'">'+series.map(([label,amount],row)=>{
        const tiles=Array.from({length:max},(_,n)=>`<i class="${n<amount?(row===0?'inked':'striped'):''}"></i>`).join("");
        return `<div><div class="count-title"><span>${label}</span><b>${amount} / ${max}</b></div><div class="ticks" aria-hidden="true">${tiles}</div></div>`;
      }).join("")+"</div>";
    }
    if (!mini && key==="slots") {
      graphic=`<div class="slots" aria-hidden="true">${Array.from({length:24},(_,slot)=>{
        const pct=Math.min(1,Math.max(0,series[0][1]-slot))*100;
        return `<i class="striped"><span style="width:${pct}%"></span></i>`;
      }).join("")}</div><div class="count-title"><span>New proposals <b>${series[0][1]}</b></span><span>Retests <b>${series[1][1]}</b></span></div>`;
    }
    return `<div class="view" data-selected="${i===active}"><span class="view-name">${name}</span>${graphic}${mini?"":`<p class="finding">${note}</p>`}</div>`;
  }).join("");
  if (mini) return `<div class="plot miniature" aria-hidden="true"><span class="plot-label">${f.label}</span>${panels}</div>`;
  return `<figure class="plot" data-chart><figcaption>${f.label}</figcaption><div class="switches" role="group" aria-label="${f.label}" hidden>${buttons}</div><div aria-live="polite">${panels}</div></figure>`;
}
