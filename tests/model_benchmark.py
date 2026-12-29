"""Explicit opt-in local model benchmark; synthetic prompts only, no hosted API."""
import argparse,json,os,re,statistics,sys,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
CASES=[('arithmetic','Return only the integer: 37 * 19','703'),('arithmetic','Return only the integer: 144 / 12','12'),('business','Revenue 9250, cost 3750. Return profit as integer only.','5500'),('logic','All birds in a fictional group are blue. K is in that group. Return only its color.','blue'),('coding','What is Python len([1,2,3])? Return only the integer.','3'),('Hindi','केवल संख्या में उत्तर दें: 12 + 9','21'),('Gujarati','ફક્ત સંખ્યા લખો: 15 + 8','23'),('Marathi','फक्त संख्या लिहा: 18 + 7','25'),('context','Document says approved budget is 80000. Return only approved budget.','80000'),('logic','Return only yes or no: is 17 a prime number?','yes')]
def main():
    p=argparse.ArgumentParser();p.add_argument('--run-local',action='store_true');p.add_argument('--output',default='benchmark-results.json');p.add_argument('--repeats',type=int,default=2,choices=range(1,4));a=p.parse_args()
    if not a.run_local or not os.getenv('NOX_REASON_MODEL'):p.error('Configure NOX_REASON_MODEL and explicitly pass --run-local; model must be installed.')
    rows=[]
    for repeat in range(a.repeats):
        for group,prompt,expected in CASES:
            t=time.perf_counter()
            try:
                result=server.model_operation('reason',{'prompt':prompt});answer=result['answer'];normalized=re.sub(r'[,\s.]+$','',answer.strip()).replace(',','').lower();rows.append({'repeat':repeat+1,'group':group,'expected':expected,'answer':answer,'pass':normalized==expected,'seconds':time.perf_counter()-t,'metrics':result.get('metrics',{})})
            except Exception as e:rows.append({'repeat':repeat+1,'group':group,'expected':expected,'pass':False,'error':str(e),'seconds':time.perf_counter()-t})
    report={'model':os.getenv('NOX_REASON_MODEL'),'count':len(rows),'passed':sum(r['pass'] for r in rows),'median_seconds':statistics.median(r['seconds'] for r in rows),'rows':rows,'note':'Exact match on repeated 10 synthetic prompts; model load metrics where supplied; repeat is not controlled cold/warm classification.'};Path(a.output).write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='rows'},ensure_ascii=False))
if __name__=='__main__':main()
