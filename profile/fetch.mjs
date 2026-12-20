import {readFile, mkdir, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping cached data or using labeled samples.')
  process.exit(0)
}
const {username} = JSON.parse(await readFile('config.json'))
async function query(selection, after=null) {
  const response = await fetch('https://api.github.com/graphql',{
    method:'POST', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({query:`query($login:String!,$after:String){user(login:$login){${selection}}}`,variables:{login:username,after}})
  })
  if (!response.ok) throw Error('GitHub HTTP '+response.status)
  const {data,errors} = await response.json()
  if(errors || !data?.user) throw Error(JSON.stringify(errors || 'Unknown user'))
  return data.user
}
const languages = {}
let cursor, result
do {
  const user = await query(`followers{totalCount}
    contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}
    repositories(first:30,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER){
      totalCount pageInfo{endCursor hasNextPage}
      nodes{name stargazerCount languages(first:100){edges{size node{name}} pageInfo{hasNextPage endCursor}}}}`,cursor)
  const {repositories:r,contributionsCollection:c} = user
  result ??= {username,followers:user.followers.totalCount,commits:c.totalCommitContributions,
    prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,stars:0,repos:r.totalCount,
    calendar:c.contributionCalendar,languages}
  for(const repo of r.nodes){
    result.stars += repo.stargazerCount
    let page=repo.languages
    while(page){
      for(const {size,node} of page.edges) languages[node.name]=(languages[node.name]||0)+size
      if(!page.pageInfo.hasNextPage) break
      page=(await query(`repository(name:${JSON.stringify(repo.name)}){languages(first:100,after:$after){
        edges{size node{name}} pageInfo{hasNextPage endCursor}}}`,page.pageInfo.endCursor)).repository.languages
    }
  }
  cursor=r.pageInfo.hasNextPage && r.pageInfo.endCursor
} while(cursor)
await mkdir('data',{recursive:true})
await writeFile('data/github.json',JSON.stringify(result))
