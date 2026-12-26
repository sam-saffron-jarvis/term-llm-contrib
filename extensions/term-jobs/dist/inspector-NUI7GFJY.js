var w,je,Bt,Q,Se,ge,et,ce,tt,Pe,Ae,nt,le=Symbol.for("pv"),me={},xe=[],Jt=/^m(i|n|o|s|text|space)$/,ot=Array.isArray,it=xe.slice,X=Object.assign;function Y(e){e&&e.parentNode&&e.remove()}function ue(e,t,o,r,a){var i={type:e,props:t,key:o,ref:r,__k:null,__:null,__b:0,__e:null,__c:null,constructor:le,__v:a||++je,__i:-1,__u:0};return!a&&w.vnode&&w.vnode(i),i}function A(e){return e.children}function fe(e,t){this.props=e,this.context=t,this.__g=0}function j(e,t){if(t!=null){for(var o;t<e.__k.length;t++)if((o=e.__k[t])&&o.__e)return o.__e;if(typeof e.type!="function"||e.props.__P)return null}return e.__&&j(e.__,e.__i+1)}function De(e){(8&e.__g||(e.__g|=8,Q.push(e),ge++))&&Se==w.debounceRendering||((Se=w.debounceRendering)||queueMicrotask)(rt)}function rt(){try{for(var e,t,o,r,a,i,d,s=1;Q.length;)if(w.__k&&w.__k(),Q.length>s&&Q.sort(et),e=Q.shift(),s=Q.length,e&&8&e.__g&&(a=e.__P)&&(r=(t=e.__v).__e,i=[],d=[],(o=X({constructor:le},t)).__v=t.__v+1,w.vnode&&w.vnode(o),Ee(a,o,t,e.__n,a.namespaceURI,32&t.__u?[r]:null,i,r||j(t),32&t.__u,d),o.__v=t.__v,o.__.__k[o.__i]=o,pt(i,o,d),t.__=t.__e=null,o.__e!=r))for(;(o=o.__)&&o.__c&&!o.props.__P;)o.__e=null,o.__k.some(function(u){return u&&(o.__e=u.__e)})}finally{(ge=Q.length)&&(Se||queueMicrotask)(rt)}}function at(e,t,o,r,a,i,d,s,u,f,l){var g,h,p,c,x,_,z,m=r.__k||xe;for(ot(t)||(t=[t]),u=Vt(o,t,m,u,_=t.length),g=0;g<_;g++)(p=o.__k[g])!=null&&(h=~p.__i&&m[p.__i]||me,p.__i=g,z=Ee(e,p,h,a,i,d,s,u,f,l),c=p.__e,(h.ref!=p.ref||8&h.__u)&&(h.ref&&Ne(h.ref,null,p,h),p.ref&&l.push(p.ref,p.__c||c,p)),x=x||c,!(4&p.__u)||p.__v&&u&&u==h.__e&&typeof p.type=="function"?typeof p.type=="function"&&z!==void 0?u=z:c&&(u=c.nextSibling):u=st(p,u,e,!h.__v),h.__&&(h.__=h.__e=null),p.__u&=-21);return o.__e=x,u}function Vt(e,t,o,r,a){var i,d,s,u,f,l,g,h,p,c=o.length,x=c,_=0,z=0,m=e.__k=Array(a);for(i=0;i<a;i++)(d=t[i])!=null&&typeof d!="boolean"&&typeof d!="function"?(typeof d!="object"||d.constructor===String?d=m[i]=ue(null,d):ot(d)?d=m[i]=ue(A,{children:d}):d.constructor===le&&d.__b?d=m[i]=ue(d.type,d.props,d.key,d.ref,d.__v):m[i]=d,u=i+_,d.__=e,d.__b=e.__b+1,s=null,~(f=d.__i=Qt(d,o,u,x))&&(x--,(s=o[f])&&(s.__u|=2)),s&&s.__v?(d.__u|=16,f==u-1?_--:f==u+1?_++:f!=u&&(f>u?_--:_++,z=1)):(~f||(a>c?_--:a<c&&_++),typeof d.type!="function"&&(d.__u|=4))):m[i]=null;if(z){for(l=[],g=[],i=0;i<a;i++)if((d=m[i])&&16&d.__u){for(_=0,h=l.length;_<h;)l[p=_+h>>1]<d.__i?_=p+1:h=p;l[_]=d.__i,g[i]=_+1}for(_=l.length;i--;)g[i]&&(g[i]==_?_--:m[i].__u|=4)}if(x)for(i=0;i<c;i++)!(s=o[i])||2&s.__u||(s.__e==r&&(r=j(s)),Ie(s,s));return r}function st(e,t,o,r){var a,i,d,s,u;if(typeof e.type=="function"){if(e.props.__P)return t;if(a=e.__k)for(i=0;i<a.length;i++)(d=a[i])&&(d.__=e,t=st(d,t,o,!1));return t}for(t&&!t.parentNode&&(t=j(e))&&!t.parentNode&&(t=null),s=e.__e,u=t;u&&u.nodeType==8;)u=u.nextSibling;for(s!=u&&(!r&&o.moveBefore&&s.parentNode?o.moveBefore(s,t):o.insertBefore(s,t||null)),t=s;(t=t&&t.nextSibling)&&t.nodeType==8&&!t.data.startsWith("$s"););return t}function Qt(e,t,o,r){var a,i=e.key,d=e.type,s=t[o],u=s&&!(2&s.__u);if(s===null&&i==null||u&&i==s.key&&d==s.type)return o;if(r>(u?1:0)){for(a=o-1;a>=0;a--)if((s=t[a])&&!(2&s.__u)&&i==s.key&&d==s.type)return a;for(a=o+1;a<t.length;a++)if((s=t[a])&&!(2&s.__u)&&i==s.key&&d==s.type)return a}return-1}function Xe(e,t,o){o==null&&(o=""),t[0]=="-"?e.setProperty(t,o):e[t]=o}function de(e,t,o,r,a){var i,d;if(t=="style")if(typeof o=="string")e.style.cssText=o;else{if(typeof r=="string"&&(e.style.cssText=r=""),r)for(t in r)o&&t in o||Xe(e.style,t);if(o)for(t in o)r&&o[t]===r[t]||Xe(e.style,t,o[t])}else if(t[0]=="o"&&t[1]=="n")typeof o!="function"&&(o=null),(e.__e||(e.__e={}))[t]=o,o&&typeof r=="function"||(d=Ae[t]||(Ae[t]=Gt(t)),(e.__a||(e.__a={}))[t]=Pe,i=t!=(t=t.replace(tt,"$1")),(t=t.slice(2))[0]<"a"&&(t=t.toLowerCase()),o?e.addEventListener(t,d,i):e.removeEventListener(t,d,i));else{if(a=="http://www.w3.org/2000/svg")t=t.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(t!="width"&&t!="height"&&t!="href"&&t!="list"&&t!="form"&&t!="tabIndex"&&t!="download"&&t!="rowSpan"&&t!="colSpan"&&t!="role"&&t!="popover"&&t in e)try{return void(e[t]=o??"")}catch{}if(typeof o=="function")return;o==null||o===!1&&t[4]!="-"?e.removeAttribute(t):e.setAttribute(t,t=="popover"&&o==1?"":o)}}function Gt(e){return function(t){var o=this.__e;if(o){if(o=o[e],t[ce]==null)t[ce]=Pe++;else if(t[ce]<this.__a[e])return;return o(w.event?w.event(t):t)}}}function Ee(e,t,o,r,a,i,d,s,u,f){var l,g,h,p,c,x,_,z,m,C,k,L,J,ee,E,V,W,O,R=t.type;if(t.constructor!==le)return null;128&o.__u&&(u=32&o.__u,l=o.__c.__z)&&(t.__u|=u,g=i=[],l.nodeType==8?s=he(l,i):i.push(l),s=i[0]||s),(l=w.__b)&&l(t);e:if(typeof R=="function"){h=d.length;try{if(z=t.props,m=(l=R.prototype)&&l.render,C=(l=R.contextType)&&r[l.__c],k=l?C?C.props.value:l.__:r,(p=o.__c)?(t.__c=p,2&p.__g&&(p.__g|=1)):(m?t.__c=p=new R(z,k):(t.__c=p=new fe(z,k),p.constructor=R,p.render=Kt),C&&C.sub(p),p.state||(p.state={}),p.__n=r,p.__g|=8,p.__h=[],p.__k=[]),m&&(p.__s||(p.__s=p.state),R.getDerivedStateFromProps&&(p.__s==p.state&&(p.__s=X({},p.__s)),X(p.__s,R.getDerivedStateFromProps(z,p.__s)))),c=p.props,x=p.state,p.__v=t,o.__c){if(z!==c&&m&&!R.getDerivedStateFromProps&&p.componentWillReceiveProps&&p.componentWillReceiveProps(z,k),t.__v==o.__v&&!(8&p.__g)||!(4&p.__g)&&p.shouldComponentUpdate&&p.shouldComponentUpdate(z,p.__s,k)===!1){t.__v!=o.__v&&(p.props=z,p.state=p.__s,p.__g&=-9),t.__e=o.__e,t.__k=o.__k,t.__k.some(function(S){S&&(S.__=t)}),xe.push.apply(p.__h,p.__k),p.__k=[],p.__h.length&&d.push(p),s=j(o);break e}p.componentWillUpdate&&p.componentWillUpdate(z,p.__s,k),m&&p.componentDidUpdate&&p.__h.push(function(){p.componentDidUpdate(c,x,_)})}else m&&!R.getDerivedStateFromProps&&p.componentWillMount&&p.componentWillMount(),m&&p.componentDidMount&&p.__h.push(p.componentDidMount);p.context=k,p.props=z,p.__P=e,p.__g&=-5,L=w.__r,J=m?1:25;do p.__g&=-9,L&&L(t),l=p.render(p.props,p.state=p.__s,p.context);while(8&p.__g&&--J);m&&(xe.push.apply(p.__h,p.__k),p.__k=[]),p.state=p.__s,p.getChildContext&&(r=X({},r,p.getChildContext())),m&&o.__c&&p.getSnapshotBeforeUpdate&&(_=p.getSnapshotBeforeUpdate(c,x)),ee=l&&l.type===A&&l.key==null?l.props.children:l,z.__P&&(l=s,a=(e=z.__P).namespaceURI,u=i=null,o.props&&o.props.__P!=e&&(o.__k.some(function(S){S&&Ie(S,S)}),o.__k=null),s=o.__k&&j(o,0)),s=at(e,ee,t,o,r,a,i,d,s,u,f),z.__P&&(t.__e=null,s=l),t.__u&=-161,g&&g.some(Y),p.__h.length&&d.push(p),1&p.__g&&(p.__g&=-4)}catch(S){if(d.length=h,t.__v=null,u||i)if(S&&S.then){if(t.__u|=128|u,i){for(~(W=i.indexOf(s||void 0))||(W=i.length);(O=i[W-1])&&O.nodeType==8;)W--;for(;W<i.length;W++)if(O=i[W])if(i[W]=null,E){if(O==V)break}else{if(O.nodeType!=8)break;O.data.startsWith("$s")&&(V=he(E=O))}}if(!E){for(;s&&s.nodeType==8&&s.nextSibling;)s=s.nextSibling;E=s}(l=he(E=t.__c.__z||(t.__c.__z=E)))?(t.__e=E,s=l):t.__e=s,s=s&&s.nextSibling}else i&&i.some(Y);else t.__e=o.__e;t.__k||(t.__k=o.__k||[]),t.__k.some(function(te){te&&(te.__=t)}),S&&S.then||lt(t),(l=o.__c)&&l.__v!=t&&((t.__c=l).__v=t),w.__e(S,t,o)}}else s=t.__e=Zt(o.__e,t,o,r,a,i,d,u,f,e);return(l=w.diffed)&&l(t),s}function he(e,t){if(e&&e.nodeType==8&&e.data.startsWith("$s"))for(var o=1;e=e.nextSibling;){if(e.nodeType==8){if(e.data.startsWith("$s"))o++;else if(e.data.startsWith("/$s")&&!--o)return e}t&&t.push(e)}}function lt(e){e&&(e.__c&&(e.__c.__g|=4),e.__k&&e.__k.some(lt))}function pt(e,t,o){for(var r=0;r<o.length;)Ne(o[r++],o[r++],o[r++]);w.__c&&w.__c(t,e),e.some(function(a){try{e=a.__h,a.__h=[],e.some(function(i){i.call(a)})}catch(i){w.__e(i,a.__v)}})}function Zt(e,t,o,r,a,i,d,s,u,f){var l,g,h,p,c,x,_,z,m=o.props||me,C=t.props,k=t.type;if(k=="svg"?a="http://www.w3.org/2000/svg":k=="math"?a="http://www.w3.org/1998/Math/MathML":a||(a="http://www.w3.org/1999/xhtml"),i){for(l=0;l<i.length;l++)if((c=i[l])&&(k?c.localName==k:c.nodeType==3)){e=c,i[l]=null;break}}if(!e){if(z=f.ownerDocument||document,!k)return z.createTextNode(C);e=z.createElementNS(a,k,C.is?C:f),s&&(w.__m&&w.__m(t,i),s=!1),i=null}if(k){if(f=k=="template"&&e.content||e,i=k=="textarea"&&C.defaultValue!=null?null:i&&it.call(f.childNodes),!s&&i)for(m={},l=0;l<e.attributes.length;l++)m[(c=e.attributes[l]).name]=c.value;for(l in m)c=m[l],l=="dangerouslySetInnerHTML"?h=c:l=="children"||l in C||l=="value"&&"defaultValue"in C||l=="checked"&&"defaultChecked"in C||de(e,l,null,c,a);for(l in C)c=C[l],l=="children"?p=c:l=="dangerouslySetInnerHTML"?g=c:l=="value"?x=c:l=="checked"?_=c:s&&typeof c!="function"||m[l]===c||de(e,l,c,m[l],a);g?(s||h&&(g.__html==h.__html||g.__html==e.innerHTML)||(e.innerHTML=g.__html),t.__k=[]):(h&&(e.textContent=""),(k=="foreignObject"||a=="http://www.w3.org/1998/Math/MathML"&&Jt.test(k))&&(a="http://www.w3.org/1999/xhtml"),at(f,p,t,o,r,a,i,d,i?i[0]:o.__k&&j(o,0),s,u),i&&i.some(Y)),s&&k!="textarea"||(l="value",k=="progress"&&x==null?e.removeAttribute(l):x==null||x===e[l]&&(k!="progress"||x)||de(e,l,x,m[l],a),l="checked",_!=null&&_!=e[l]&&de(e,l,_,m[l],a))}else m===C||s&&e.data==C||(e.data=C);return e}function Ne(e,t,o,r){try{typeof e=="function"?t?t.__x=e(t)||1:r&&(r=r.__c||r.__e)&&(t=r.__x)&&(r.__x=null,typeof t=="function"?t():e(null)):e.current=t}catch(a){w.__e(a,o)}}function Ie(e,t,o){var r,a,i,d;if(w.unmount&&w.unmount(e),!(r=e.ref)||r.current&&r.current!=e.__e||Ne(r,null,t,e),r=e.__c){if(r.componentWillUnmount)try{r.componentWillUnmount()}catch(s){w.__e(s,t)}r.__P=r.__n=null}if(r=e.__k)for(d=0;d<r.length;d++)r[d]&&Ie(r[d],t,typeof e.type!="function"||o&&!e.props.__P);o||((r=e.__c)&&(r=r.__z)&&(a=he(r,i=[]))&&(r==e.__e&&i.some(Y),Y(a),Y(r)),Y(e.__e)),e.__e=e.__c=e.__=null}function Kt(e,t,o){return this.constructor(e,o)}function Le(e,t){var o,r,a,i;w.__&&w.__(e,t),t.nodeType==9&&(t=t.documentElement),r=(o=e&&32&e.__u)?null:t.__k,t.__k=ue(A,{children:[e]}),a=[],i=[],Ee(t,t.__k,r||me,me,t.namespaceURI,r?null:t.firstChild?it.call(t.childNodes):null,a,r?r.__e:t.firstChild,o,i),pt(a,t.__k,i),t.__k.props.children=null}function dt(e){function t(o){var r,a;return this.getChildContext||(r=new Set,(a={})[t.__c]=this,this.getChildContext=function(){return a},this.shouldComponentUpdate=function(i){this.props.value!=i.value&&r.forEach(function(d){d.__g|=4,De(d)})},this.sub=function(i){r.add(i);var d=i.componentWillUnmount;i.componentWillUnmount=function(){r.delete(i),d&&d.call(i)}}),o.children}return t.__c="__cC"+nt++,t.__=e,t.Provider=(t.Consumer=function(o,r){return o.children(r)}).contextType=t,t}w={__e:function(e,t,o,r){for(var a,i,d;t=t.__;)if((a=t.__c)&&(t=a.__v)&&!(1&a.__g)){a.__g|=4;try{if((d=(i=a.constructor)&&i.getDerivedStateFromError)&&a.setState(i.getDerivedStateFromError(e)),a.componentDidCatch&&(a.componentDidCatch(e,r||{}),d=1),d&&8&a.__g)return void(a.__g|=2)}catch(s){e=s}}throw ge=0,e}},je=0,Bt=function(e){return e!=null&&e.constructor===le},fe.prototype.setState=function(e,t){var o=this.__s;o&&o!=this.state||(o=this.__s=X({},this.state)),typeof e=="function"&&(e=e(X({},o),this.props)),e&&(X(o,e),this.__v&&(t&&this.__k.push(t),De(this)))},fe.prototype.forceUpdate=function(e){this.__v&&(this.__g|=4,e&&this.__h.push(e),De(this))},fe.prototype.render=A,Q=[],ge=0,et=function(e,t){return e.__v.__b-t.__v.__b},ce=Symbol(),tt=/(PointerCapture)$|Capture$/i,Pe=0,Ae={},nt=0;var _t,I,ct,$e=Object.is,_e=0,bt=[],be=[],D=w,ut=D.__r,ft=D.diffed,ht=D.__c,gt=D.unmount;function ve(e){var t=_t++;D.__h&&D.__h(I,t,_e||e),_e=0;var o=I.__H||(I.__H={__:[],__h:[]});return o.__[t]||(o.__[t]={})}function b(e){return _e=1,Yt(kt,e)}function Yt(e,t,o){var r,a=ve(2);return a.t=e,a.__c||(a.__=[o?o(t):kt(void 0,t),function(i){var d=(a.__N||a.__)[0],s=a.t(d,i);$e(d,s)||(a.__N=[s,a.__[1]],a.__c.setState({}))}],a.__c=I,I.__f||(I.__f=!0,I.shouldComponentUpdate=(r=I.shouldComponentUpdate,function(i,d,s){var u=this.__H;if(!u)return!0;var f=!1,l=this.props!=i;if(u.__.some(function(h){h.__N&&(f=!0,$e(h.__[0],h.__N[0])||(l=!0))}),r){var g=r.call(this,i,d,s);return f?g||l:g}return!f||l}))),a.__}function $(e,t){var o=ve(3);!D.__s&&yt(o.__H,t)&&(o.__P=!0,o.__=e,o.u=t,I.__H.__h.push(o))}function qe(e){return _e=5,we(function(){return{current:e}},[])}function we(e,t){var o=ve(7);return yt(o.__H,t)&&(o.__=e(),o.__H=t),o.__}function vt(e){var t=I.context[e.__c],o=ve(9);return o.c=e,t?(o.__==null&&(o.__=!0,t.sub(I)),t.props.value):e.__}function wt(e){for(var t,o=[],r=function(){try{pe(t)}catch(a){e?D.__e(a,{__:(t=t.__P)&&t.__v}):(t.__c=function(){throw a},o.push(t))}};t=be.shift();)r();be=o}function Xt(){var e;do for(wt(1);e=bt.shift();){var t=e.__H;if(e.__P&&t)try{t.__h.some(pe),t.__h.some(He),t.__h=[]}catch(o){t.__h=[],D.__e(o,e.__v)}}while(be.length)}D.__k=wt,D.__r=function(e){ut&&ut(e);var t=e.__c,o=t.__H;o&&(I==t?t.__h=[]:(o.__h.some(pe),o.__h.some(He)),o.__h=[],o.__.some(function(r){r.__N&&(r.__=r.__N),r.u=r.__N=void 0})),I=t,_t=0},D.diffed=function(e){ft&&ft(e);var t=e.__c;t&&t.__H&&(t.__H.__h.length&&xt(bt.push(t)),t.__H.__.some(function(o){o.u&&(o.__H=o.u)})),I=null},D.__c=function(e,t){t.some(function(o){try{o.__h.some(pe),o.__h=o.__h.filter(function(r){return!r.__||He(r)})}catch(r){o.__h=[function(){throw r}]}}),ht&&ht(e,t)},D.unmount=function(e){gt&&gt(e);var t,o,r=e.__c;r&&r.__H&&(r.__H.__.some(function(a){try{if(a.__P&&a.__c){if(o===void 0){for(o=e.__;o&&(!o.__c||!o.__c.__P);)o=o.__;o=o&&o.__c}a.__P=o,xt(be.push(a))}else pe(a)}catch(i){t=i}}),r.__H=void 0,t&&D.__e(t,r.__v))};var mt=typeof requestAnimationFrame=="function";function jt(e){var t=function(){clearTimeout(o),mt&&cancelAnimationFrame(r),setTimeout(e)},o=setTimeout(t,35),r=mt&&requestAnimationFrame(t)}function xt(e){e!=1&&ct==D.requestAnimationFrame||((ct=D.requestAnimationFrame)||jt)(Xt)}function pe(e){var t=e.__c;typeof t=="function"&&(e.__c=void 0,t())}function He(e){e.__c=e.__()}function yt(e,t){return!e||e.length!=t.length||t.some(function(o,r){return!$e(o,e[r])})}function kt(e,t){return typeof t=="function"?t(e):t}var ze=Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",oe=ze.split("/").at(-1).replaceAll("_"," "),Ce=e=>new Intl.DateTimeFormat("en-GB",{timeZone:ze,...e}),en=Ce({day:"numeric",month:"short"}),tn=Ce({hour:"2-digit",minute:"2-digit",hourCycle:"h23"}),nn=Ce({weekday:"long",day:"numeric",month:"long"}),zt=Ce({day:"numeric",month:"long",year:"numeric"}),N=e=>e?tn.format(new Date(e)):"\u2014",Z=e=>e?en.format(new Date(e)):"\u2014",Ct=e=>e?nn.format(new Date(e)):"\u2014",G=(e,t)=>!!e&&zt.format(new Date(e))===zt.format(new Date(t)),q=(e,t)=>e?(G(e,t)?"Today":Z(e))+" \xB7 "+N(e):"\u2014",P=e=>e?.startedAt||e?.createdAt||e?.scheduledFor,F=e=>["running","claimed","queued"].includes(e?.status),Fe=e=>["failed","timed_out"].includes(e?.status),H=e=>F(e)?"go":e?.status==="failed"?"bad":e?.status==="timed_out"?"late":e?.status==="succeeded"?"ok":"idle",B=e=>e?.status?e.status[0].toUpperCase()+e.status.slice(1).replaceAll("_"," "):"No runs";function ie(e,t){return!e?.startedAt||!e.finishedAt&&!F(e)?null:Math.max(0,(e.finishedAt?Date.parse(e.finishedAt):t)-Date.parse(e.startedAt))}function K(e,t){let o=ie(e,t);if(o==null)return"\u2014";if(o<1e3)return Math.round(o)+"ms";let r=Math.floor(o/1e3);return r>=3600?`${Math.floor(r/3600)}h ${Math.floor(r/60)%60}m`:r>=60?`${Math.floor(r/60)}m ${r%60}s`:r+"s"}var We=e=>e.agent?"@"+e.agent:e.runnerType==="llm"?"Agent":"Program";function Ue(e){if(e.triggerType!=="cron")return!1;let[t,o]=e.cronExpression?.trim().split(/\s+/)||[];return o==="*"||!!t?.match(/[*\/,-]/)}function re(e){if(e.triggerType==="manual")return"Manual";if(e.triggerType==="once")return"One time";let t=e.cronExpression||"";if(t==="* * * * *")return"Every minute";let o=t.match(/^\*\/(\d+) \* \* \* \*$/);return o?`Every ${o[1]} min`:/^\d+ \* \* \* \*$/.test(t)?"Hourly":/^\d+ \d+ \* \* \*$/.test(t)?"Daily":/^\d+ \d+ \* \* \d$/.test(t)?"Weekly":Ue(e)?"Recurring":"Cron"}function ae(e,t){return e.enabled?e.nextRunAt?(G(e.nextRunAt,t)?"":Z(e.nextRunAt)+" ")+N(e.nextRunAt):"\u2014":e.triggerType==="once"?"Inactive":"Paused"}function ye(e){return F(e.lastRun)?"Running":e.triggerType==="manual"?"Manual":e.enabled?Fe(e.lastRun)?"Needs attention":Ue(e)?"Frequent":e.lastRun?"Recent":"No runs yet":e.triggerType==="once"?"Past & inactive":"Paused"}var ke=["Needs attention","Running","Recent","Frequent","No runs yet","Paused","Past & inactive","Manual"],Oe=(e,t)=>!t||[e.name,e.agent,e.runnerType,e.triggerType,e.id].some(o=>o?.toLowerCase().includes(t.toLowerCase().trim()));function on(e){return e.sort((t,o)=>ke.indexOf(ye(t))-ke.indexOf(ye(o))||(Date.parse(P(o.lastRun))||0)-(Date.parse(P(t.lastRun))||0)||t.name.localeCompare(o.name))}function Be(e,t){if(!t.canControl||!t.name||typeof e.read!="function")return[];let o=[];return t.triggerType==="cron"&&o.push(t.enabled?"pause":"resume"),t.enabled&&["cron","manual"].includes(t.triggerType)&&o.push("runNow"),o.filter(r=>typeof e[r]=="function")}async function Mt(e,t,o){let r=await e.read(t.id);if(["id","name","enabled","runnerType","agent","triggerType","cronExpression","timezone"].some(d=>r[d]!==t[d])||!Be(e,r).includes(o))throw Object.assign(new Error("Job changed"),{status:409});let i=await e[o](t.id,t.name);if(i.id!==t.id||i.enabled!==(o!=="pause")||o==="runNow"&&!i.runId)throw new Error("No receipt");return i}async function Tt(e,t){let o=new Map,r=0;for(;;){let{items:a,total:i}=await e.list({limit:200,offset:r});if(t())return[];for(let d of a)o.set(d.id,d);if(r+=a.length,r>=i)break;if(!a.length)throw Error("Incomplete page")}return on([...o.values()])}function Rt(e,t){let o=[],r=[];for(let a of e){if(a.triggerType==="manual")continue;let i=a.lastRun?.scheduledFor||P(a.lastRun),d=G(i,t),s=a.enabled&&G(a.nextRunAt,t);if(a.enabled&&Ue(a)){r.push(a);continue}d&&o.push({j:a,t:i,r:a.lastRun}),s&&o.push({j:a,t:a.nextRunAt})}return{rows:o.sort((a,i)=>Date.parse(a.t)-Date.parse(i.t)),repeat:r}}function St(e,t){let o=e.findIndex(r=>r.id===t);return o<0?void 0:e.slice(o+1).find(r=>r.status==="succeeded")}function At(e){let t=new Map,o=!1;function r(a,i=100){let d="full:"+a,s=i===100?d:"recent:"+a;if(t.has(d))return t.get(d);if(!t.has(s)){let u=e.runs({jobId:a,limit:i}).then(f=>f.items);t.set(s,u),u.catch(()=>t.delete(s))}return t.get(s)}return{history:r,stop(){o=!0,t.clear()},async pool(a,i,d=()=>!1){let s=0;async function u(){for(;!o&&!d()&&s<a.length;){let f=a[s++],l;try{l=f.lastRun?await r(f.id,14):[]}catch{l=null}o||i(f.id,l)}}await Promise.all(Array.from({length:3},u))}}}var Dt={pause:"M6 4h4v16H6zM14 4h4v16h-4z",refresh:"M4 10a8 8 0 1 1 1 7M4 4v6h6",terminal:"M4 5l7 7-7 7M13 19h7",inbox:"M3 13l3-9h12l3 9v6H3zM3 13h5l2 3h4l2-3h5",grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",calendar:"M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M7 14h3m4 0h3M7 17h3",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",search:"M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M15.5 15.5L21 21",moon:"M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z",sun:"M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",ok:"M5 12l4 4L19 6",bad:"M6 6l12 12M6 18L18 6",late:"M12 5v8m0 4v1",go:"M6 4l13 8-13 8Z",idle:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",arrow:"M5 12h14m-6-6 6 6-6 6",prev:"M19 12H5m6-6-6 6 6 6",history:"M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2",drive:"M3 13l3-9h12l3 9v7H3zM3 13h18M7 16.5h.5m3 0h.5",chat:"M4 4h16v13H9l-5 4zM8 9h8m-8 4h5",spark:"M10 3l2.5 7L19 12l-6.5 2.5L10 22l-2.5-7.5L1 12l6.5-2L10 3zM19 2v6m-3-3h6",compare:"M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4",code:"M8 7l-5 5 5 5m8-10 5 5-5 5M14 4l-4 16",chev:"M9 5l7 7-7 7",up:"M6 15l6-6 6 6",down:"M6 9l6 6 6-6"};var rn=Symbol.for("pv"),an=0;function n(e,t,o,r,a,i){t||(t={});var d,s,u=t;if("ref"in u&&typeof e!="function")for(s in u={},t)s=="ref"?d=t[s]:u[s]=t[s];var f={type:e,props:u,key:o,ref:d,__k:null,__:null,__b:0,__e:null,__c:null,constructor:rn,__v:--an,__i:-1,__u:0};return(a||i)&&(f.__source=a,f.__self=i),w.vnode&&w.vnode(f),f}var Je=dt(null),T=()=>vt(Je),y=({k:e})=>n("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:n("path",{d:Dt[e]})}),Ve=({r:e})=>n("span",{title:e?B(e):"Scheduled",class:"sicon "+H(e),children:n(y,{k:H(e)})}),se=({r:e})=>n("span",{class:"pill "+H(e),children:[n(y,{k:H(e)}),B(e)]}),Qe=({children:e})=>{let{refresh:t}=T();return n("div",{class:"stat",children:[n("span",{children:e}),n("button",{class:"box",onClick:t,children:"Retry"})]})};function Pt(){let e=matchMedia("(max-width:630px)"),[t,o]=b(e.matches);return $(()=>{let r=()=>o(e.matches);return e.addEventListener("change",r),()=>e.removeEventListener("change",r)},[]),t}function Ge(){let{q:e,setQ:t}=T();return n("label",{class:"search",children:[n(y,{k:"search"}),n("input",{type:"search","aria-label":"Find a job",placeholder:"Find a job",value:e,onInput:o=>t(o.currentTarget.value)}),n("kbd",{children:"/"})]})}function Ze({rows:e}){return e.filter(([,t])=>t!=null&&t!=="").map(([t,o])=>n("div",{class:"kv",children:[n("span",{children:t}),n("code",{children:o})]},t))}function Et({job:e}){let{ui:t}=T(),[o,r]=b(null),[a,i]=b(""),[d,s]=b(0);if($(()=>{let g=!1;return t.jobs.definition(e.id).then(h=>{if(!g){if(h.id!==e.id||h.runnerType!==e.runnerType){i("The job changed. Refresh the catalogue.");return}r(h)}},h=>{g||i({403:"The host denied access to this definition. Check owner access.",404:"Job not found. Refresh the catalogue.",501:"This scheduler does not support definition previews."}[h?.status]??"Could not load the definition. Check the scheduler.")}),()=>{g=!0}},[e.id,d]),a)return n("div",{class:"warning",children:[a," ",n("button",{class:"link",onClick:()=>{i(""),s(g=>g+1)},children:"Retry"})]});if(!o)return n("div",{class:"hint",role:"status",children:"Loading definition\u2026"});let{program:u,llm:f,retryPolicy:l}=o;return n("section",{class:"definition",children:[(o.redacted||o.truncated)&&n("p",{class:"warning",children:[o.redacted?"Sensitive text was removed. ":"",o.truncated?"Preview shortened.":""]}),u&&n(A,{children:[n("h3",{children:u.shell?"Shell command":"Program"}),n("pre",{children:u.command}),u.args.length>0&&n(A,{children:[n("h3",{children:"Arguments"}),n("ol",{children:u.args.map((g,h)=>n("li",{children:n("code",{children:JSON.stringify(g)})},h))})]}),n("p",{class:"mini-note",children:"Environment variables are omitted."}),n(Ze,{rows:[["Working directory",u.cwd]]})]}),f&&n(A,{children:[n("h3",{children:["Instructions for @",f.agentName]}),n("pre",{children:f.instructions}),n("p",{class:"mini-note",children:"This preview omits the system message, directory permissions, search settings, output token limit and model policy."}),f.continueWith&&n(A,{children:[n("h3",{children:"Follow-up"}),n("pre",{children:f.continueWith})]}),n(Ze,{rows:[["Working directory",f.cwd],["Provider override",f.provider],["Model override",f.model],["Turn limit",f.maxTurns],["Tools",f.tools],["Skills",f.skills],["Progressive",f.progressive?"Yes":void 0],["Stop when",f.stopWhen]]})]}),n("h3",{children:"Execution"}),n(Ze,{rows:[["Timeout",o.timeoutSeconds+"s"],["Concurrency",o.concurrencyPolicy==="forbid"?"No overlapping runs":`${o.concurrencyPolicy} \xB7 ${o.maxConcurrentRuns} max`],["Missed runs",o.misfirePolicy],["Max attempts",l.maxAttempts],["Retry delay",l.maxAttempts>1?`${l.backoff} \xB7 ${l.initialDelay} (max ${l.maxDelay})`:null]]})]})}var Ke={pause:"Pause",resume:"Resume",runNow:"Run now"};function Nt({job:e}){let{ui:t,command:o,busy:r,notice:a,refresh:i}=T(),[d,s]=b(""),u=e.triggerType==="cron",f=Be(t.jobs,e);if(!f.length)return null;let l={pause:"Future scheduled starts will stop. Queued and running attempts will continue.",resume:"Scheduling will restart at the next matching time. Missed starts will not be replayed.",runNow:`Queue one extra attempt immediately.${u?" The regular schedule stays unchanged.":""}${F(e.lastRun)?" Another attempt is already active.":""}`},g=a?.id===e.id?a:null,h=d&&f.includes(d);return n("div",{class:"controls",children:h?n("div",{class:"decision",children:[n("b",{children:[Ke[d]," \xB7 ",e.name,"?"]}),n("p",{children:l[d]}),n("div",{class:"wrap",children:[n("button",{class:"box",onClick:()=>s(""),children:"Cancel"}),n("button",{class:"box apply",disabled:r,onClick:()=>{s(""),o(e,d)},children:["Confirm ",Ke[d].toLowerCase()]})]})]}):n("div",{class:"wrap",children:[f.map(p=>n("button",{class:"box",disabled:r||g?.error,title:l[p],onClick:()=>s(p),children:[n(y,{k:p==="pause"?"pause":p==="runNow"?"go":"clock"}),Ke[p]]},p)),r&&n("small",{role:"status",children:"Waiting for the scheduler\u2026"}),g&&!r&&n("span",{role:"status",class:g.error?"warning":"action-result",children:[g.text,g.error&&n("button",{class:"link",onClick:i,children:"Refresh"})]})]})})}function sn({job:e}){let{now:t}=T(),o=[["Schedule",re(e)],["State",e.enabled?"Enabled":e.triggerType==="once"?"Inactive":"Paused"],["Runner",We(e)],["Next run",ae(e,t)],["Last started",q(e.lastRun?.startedAt,t)],["Cron",e.cronExpression],["Scheduler zone",e.timezone],["Run at",e.runAt&&q(e.runAt,t)],["Displayed in",ze],["Job ID",e.id]];return n(A,{children:o.filter(([,r])=>r).map(([r,a])=>n("div",{class:"kv",children:[n("span",{children:r}),r==="Cron"||r==="Job ID"?n("code",{children:a}):n("b",{children:a})]},r))})}function ln({runs:e,run:t,select:o}){let{now:r,small:a}=T(),[i,d]=b(""),s=a?8:14,u=Math.max(0,e.findIndex(c=>c.id===t.id)),f=Math.floor(u/s)*s,l=e.slice(f,f+s).reverse(),g=l.reduce((c,x)=>(ie(c,r)||0)>(ie(x,r)||0)?c:x),h=c=>`${q(P(c),r)} \xB7 ${B(c)} \xB7 ${K(c,r)}`;function p(c){d(""),o(c)}return n("div",{class:"history",children:[n("div",{class:"row spread histhead",children:[n("h3",{children:"Run duration"}),n("small",{children:i||`${l.length} ${l.length===1?"attempt":"attempts"} \xB7 max ${K(g,r)}`})]}),n("div",{class:"bars",children:l.map(c=>n("button",{title:h(c),"aria-label":h(c),"aria-pressed":c.id===t.id,onFocus:()=>d(h(c)),onBlur:()=>d(""),onMouseEnter:()=>d(h(c)),onMouseLeave:()=>d(""),class:c.id===t.id?"picked":"",style:{color:`var(--${{ok:"green",bad:"red",late:"gold",go:"blue",idle:"dim"}[H(c)]})`},onClick:()=>p(c),children:n("i",{class:"bar "+H(c),style:{height:Math.max(6,(ie(c,r)||0)/(ie(g,r)||1)*89)+"%"}})},c.id))}),n("div",{class:"row spread histfoot",children:[n("button",{disabled:f+s>=e.length,onClick:()=>p(e[f+s]),children:[n(y,{k:"prev"}),"Older"]}),n("span",{class:"range",children:[Z(P(l[0])),l.length>1&&(G(P(l[0]),P(l.at(-1)))?` \xB7 ${N(P(l[0]))} \u2013 ${N(P(l.at(-1)))}`:` \u2013 ${Z(P(l.at(-1)))}`)]}),n("button",{disabled:!f,onClick:()=>p(e[f-1]),children:["Newer",n(y,{k:"arrow"})]})]})]})}function It({run:e}){let{ui:t,close:o,refresh:r,now:a}=T(),[i,d]=b(),[s,u]=b(!1),[f,l]=b(""),[g,h]=b(!1);if($(()=>{let m=!1,C;async function k(){if(!m){if(document.hidden){C=setTimeout(k,5e3);return}try{let L=await t.jobs.run(e.id);if(m)return;if(L.id!==e.id||L.jobId!==e.jobId)throw Error();d(L),F(L)?C=setTimeout(k,5e3):F(e)&&r()}catch{m||u(!0)}}}return k(),()=>{m=!0,clearTimeout(C)}},[e.id]),s)return n(Qe,{children:"Run output unavailable."});if(!i)return n("div",{class:"hint",children:"Loading output\u2026"});let p=[["stderr",i.stderr],["Response",i.response],["stdout",i.stdout]].filter(([,m])=>m);i.status==="succeeded"&&p.reverse();let c=p.find(([m])=>m===f)||p[0],x=i.outputUnavailable?"Output is unavailable.":i.outputTruncated?"Preview shortened by the server.":i.truncated?"The runner truncated this output.":null;async function _(){try{await t.sessions.open(i.sessionId),o()}catch{h(!0)}}let z=[!c&&i.exitCode!=null?"exit "+i.exitCode:"",i.turnCount!=null?i.turnCount+" turns":"",i.inputTokens!=null?i.inputTokens.toLocaleString()+" in":"",i.outputTokens!=null?i.outputTokens.toLocaleString()+" out":""].filter(Boolean).join(" \xB7 ");return n("div",{class:"output",children:[i.error&&n("div",{class:"warning break",style:{marginBottom:9},children:i.error}),c?n("div",{class:"console",children:[n("div",{class:"row top",children:[p.map(([m])=>n("button",{class:m===c[0]?"active":"",onClick:()=>l(m),children:m},m)),n("div",{class:"grow"}),n("small",{children:i.exitCode!=null?"exit "+i.exitCode:F(i)?"partial":""})]}),n("pre",{class:c[0]==="stderr"?"error":"",children:c[1]},c[0])]}):!x&&!i.error&&n("div",{class:"hint",children:F(i)?"Waiting for output\u2026":"No output recorded."}),x&&n("div",{class:"hint",children:x}),n("div",{class:"compare",children:[n("small",{children:F(i)?"Refreshes every 5 seconds":z||i.exitReason?.replaceAll("_"," ")||""}),i.sessionId&&t.sessions?.open&&n("button",{class:"box",onClick:_,children:[n(y,{k:"chat"}),"Open chat",n(y,{k:"arrow"})]})]}),g&&n("div",{class:"warning",children:"Could not open this chat."}),n("details",{class:"runmeta",children:[n("summary",{class:"small",style:{cursor:"pointer"},children:"Run details"}),[["Run ID",i.id],["Trigger",i.trigger],["Attempt",String(i.attempt??1)],["Scheduled",q(i.scheduledFor,a)],["Started",q(i.startedAt,a)],["Finished",q(i.finishedAt,a)],["Exit reason",i.exitReason]].filter(([,m])=>m).map(([m,C])=>n("div",{class:"kv",children:[n("span",{children:m}),n("code",{children:C})]},m))]})]})}function pn({job:e,requested:t}){let{snap:o,now:r}=T(),[a,i]=b(),[d,s]=b(t),[u,f]=b(!1);if($(()=>{let h=!1;return o.history(e.id).then(p=>{h||i(p)},()=>{h||i(null)}),()=>{h=!0}},[e.id,o]),a===null)return n(Qe,{children:"Could not load attempts."});if(!a)return n("div",{class:"hint",children:"Loading attempts\u2026"});if(!a.length)return n("div",{class:"hint",children:"No attempts recorded."});let l=a.find(h=>h.id===d)||a[0],g=St(a,l.id);return n(A,{children:[d&&l.id!==d&&n("div",{class:"warning",children:"Requested attempt not in recent history. Showing latest."}),n(ln,{runs:a,run:l,select:h=>{s(h.id),f(!1)}}),n("div",{class:"row wrap runline",children:[n("h2",{children:q(P(l),r)}),n(se,{r:l}),n("div",{class:"grow"}),n("span",{class:"small row",children:[n(y,{k:"clock"}),K(l,r)]})]}),n(It,{run:l},l.id),g?n(A,{children:[n("div",{class:"compare keyline",children:[n("button",{class:"link",style:{marginTop:8},onClick:()=>f(!u),"aria-expanded":u,children:[n(y,{k:"compare"}),u?"Hide comparison":"Compare with last success"]}),n("small",{children:[Z(P(g))," \xB7 ",K(g,r)]})]}),u&&n(A,{children:[n("div",{class:"wrap comp",children:[n("h3",{children:q(P(g),r)}),n(se,{r:g})]}),n(It,{run:g},"prev"+g.id)]})]}):l.status!=="succeeded"&&n("div",{class:"hint",children:["No earlier success in the ",a.length," most recent"," ",a.length===1?"attempt":"attempts","."]})]})}function Me({job:e,selection:t}){let{now:o,ui:r}=T(),[a,i]=b(t?.schedule||!e.lastRun?"schedule":"runs");return n("div",{class:"detail",children:[n("div",{class:"row titleline",children:[n("div",{class:"tile "+(e.runnerType==="llm"?"agent":"go"),children:n(y,{k:e.runnerType==="llm"?"spark":"terminal"})}),n("div",{class:"grow",children:[n("h1",{children:e.name}),n("div",{class:"subtitle",children:[n("span",{children:We(e)}),n("span",{children:re(e)}),e.nextRunAt&&n("span",{children:["Next: ",ae(e,o)]}),!e.enabled&&n("span",{children:e.triggerType==="cron"?"Paused":"Inactive"})]})]})]}),n(Nt,{job:e}),n("div",{class:"tabs",children:[n("button",{"aria-pressed":a==="runs",class:a==="runs"?"active":"",onClick:()=>i("runs"),children:[n(y,{k:"history"}),"Runs"]}),r.jobs.definition&&n("button",{"aria-pressed":a==="definition",class:a==="definition"?"active":"",onClick:()=>i("definition"),children:[n(y,{k:"terminal"}),"Definition"]}),n("button",{"aria-pressed":a==="schedule",class:a==="schedule"?"active":"",onClick:()=>i("schedule"),children:[n(y,{k:"calendar"}),"Schedule"]})]}),a==="definition"?n(Et,{job:e}):a==="schedule"?n(sn,{job:e}):n(pn,{job:e,requested:t?.run})]})}function dn({job:e,current:t}){let{now:o,pick:r}=T(),a=e.lastRun,i=P(a)||e.nextRunAt,d=a?[B(a),a.exitCode?"exit "+a.exitCode:e.agent?"@"+e.agent:"",K(a,o)].filter(Boolean).join(" \xB7 "):e.enabled?re(e):"Inactive";return n("button",{class:"entry "+(t?"selected":""),title:e.name,onClick:()=>r(e),children:[n(Ve,{r:a}),n("div",{class:"grow",children:[n("div",{class:"name trim",children:e.name}),n("small",{class:"trim",children:d})]}),n("span",{class:"stamp",children:G(i,o)?N(i):Z(i)})]})}function Lt({jobs:e,selection:t,back:o}){let{q:r,small:a}=T(),[i,d]=b(new Set(["Manual","Paused","Past & inactive"])),s=e.filter(l=>Oe(l,r)),u=s.find(l=>l.id===t?.id)||!r&&s[0],f=!!u&&(!a||!!t);return n("div",{class:"split",children:[n("aside",{class:"area rail "+(a&&f?"hidden":""),children:[n(Ge,{}),!s.length&&n("div",{class:"empty",children:"No matching jobs"}),ke.map(l=>{let g=s.filter(p=>ye(p)===l);if(!g.length)return null;let h=!r&&i.has(l);return n("div",{children:[n("button",{class:"group",disabled:!!r,"aria-expanded":!h,onClick:()=>{let p=new Set(i);h?p.delete(l):p.add(l),d(p)},children:[l,n("span",{class:"count "+(l==="Needs attention"?"bad":l==="Running"?"go":"idle"),children:g.length}),n(y,{k:h?"chev":"down"})]}),!h&&g.map(p=>n(dn,{job:p,current:f&&u.id===p.id},p.id))]},l)})]}),!a&&!u&&n("div",{class:"empty",children:"Select a job to inspect its runs."}),f&&n("main",{class:"area detailarea",children:[a&&n("button",{class:"link",style:{margin:"12px 12px 0"},onClick:o,children:[n(y,{k:"prev"}),"Inbox"]}),n(Me,{job:u,selection:u.id===t?.id?t:null})]},u.id)]})}function cn({job:e,rows:t,count:o}){let{now:r,pick:a}=T();return t?n("div",{class:"cells",children:Array.from({length:o},(i,d)=>{let s=t[o-d-1];if(!s)return n("span",{class:"cell none"},d);let u=`${e.name} \xB7 ${q(P(s),r)} \xB7 ${B(s)} \xB7 ${K(s,r)}`;return n("button",{class:"cell "+H(s),"aria-label":u,title:u,onClick:()=>a(e,s),children:n(y,{k:H(s)})},d)})}):n("small",{children:t===null?"Could not load":"Loading\u2026"})}function $t(e){let{snap:t}=T(),[o,r]=b({});return $(()=>{let a=!1;return t.pool(e,(i,d)=>{a||r(s=>({...s,[i]:d}))},()=>a),()=>{a=!0}},[e,t]),o}function Ht({jobs:e}){let{q:t,pick:o,now:r,small:a}=T(),[i,d]=b("scheduled"),[s,u]=b(40),f=a?8:14,l=we(()=>e.filter(c=>Oe(c,t)&&{manual:c.triggerType==="manual",scheduled:c.enabled&&c.triggerType!=="manual",agents:c.runnerType==="llm",recent:c.enabled&&c.triggerType!=="manual",paused:!c.enabled,all:!0}[i]).slice(0,s),[e,i,t,s]),g=$t(l),h=i==="recent"?l.filter(c=>g[c.id]?.slice(0,f).some(Fe)):l,p=l.some(c=>g[c.id]===void 0);return n("div",{class:"area page",children:n("div",{class:"shell",children:[n("div",{class:"toolbar row",children:[n("div",{class:"grow",children:[n("h1",{children:"Run history"}),n("p",{children:["Last ",f," attempts per job, newest on the right."]})]}),n(Ge,{}),n("select",{"aria-label":"Filter jobs",value:i,onChange:c=>{d(c.currentTarget.value),u(40)},children:[["scheduled","Scheduled"],["recent","Scheduled \xB7 failures"],["agents","Agents"],["manual","Manual"],["paused","Inactive"],["all","All jobs"]].map(([c,x])=>n("option",{value:c,children:x},c))})]}),n("div",{class:"gridrow labels",children:[n("span",{children:"Job"}),n("div",{class:"row spread",children:[n("span",{children:"Older"}),n("span",{children:"Latest \u2192"})]}),n("span",{class:"state",children:"Last run"}),n("span",{class:"last",children:"Next"})]}),h.map(c=>{let x=g[c.id],_=x?.[0]||c.lastRun;return n("div",{class:"gridrow",children:[n("button",{class:"jobname",title:c.name,onClick:()=>o(c),children:[n(y,{k:c.runnerType==="llm"?"spark":"terminal"}),n("span",{class:"trim",children:c.name})]}),c.lastRun?n(cn,{job:c,rows:x,count:f}):n("small",{children:"No runs"}),n(se,{r:_}),n("span",{class:"last",children:ae(c,r)})]},c.id)}),!h.length&&n("div",{class:"empty",children:p?"Loading history\u2026":"No matching jobs"}),i==="recent"&&l.some(c=>g[c.id]===null)&&n("div",{class:"warning",children:"Some histories could not be loaded."}),l.length===s&&n("button",{class:"box showmore",onClick:()=>u(s+40),children:"Load more"}),n("div",{class:"wrap legend small",children:Object.entries({ok:"Succeeded",bad:"Failed",late:"Timed out",go:"Active",idle:"Other"}).map(([c,x])=>n("span",{class:"row",children:[n("i",{class:c}),x]},c))})]})})}function un({row:{j:e,r:t,t:o}}){let{pick:r}=T();return n("button",{title:e.name,class:"event",onClick:()=>r(e,t,!t),children:[n("time",{children:N(o)}),n("span",{class:"track",children:n(Ve,{r:t})}),n("span",{class:"grow trim",children:e.name}),t?n(se,{r:t}):n("small",{children:"Next"}),n(y,{k:"chev"})]})}function qt({jobs:e}){let{now:t,pick:o}=T(),[r,a]=b(-1),[i,d]=b(!0),{rows:s,repeat:u}=we(()=>Rt(e,t),[e,t]),f=$t(u),l=Array.from({length:24},()=>[]);for(let c of s)l[Number(N(c.t).slice(0,2))].push(c);let g=r===-1?s.filter(c=>!i||c.r?.status!=="succeeded"):l[r],h=c=>("0"+c).slice(-2),p=c=>c.map(x=>n(un,{row:x},x.j.id+(x.r?.id||"next")));return n("div",{class:"area page",children:n("div",{class:"shell",children:[n("div",{class:"datehead row spread",children:[n("h1",{children:Ct(t)}),n("span",{class:"mut row zone",children:[N(t)," \xB7 ",oe]})]}),n("div",{class:"sky",children:[n("div",{class:"row spread",children:[n("h3",{children:"Latest & next runs"}),n("small",{children:"Excludes frequent jobs"})]}),n("div",{class:"hours",children:l.map((c,x)=>n("button",{class:"hour "+(h(x)===N(t).slice(0,2)?"current ":"")+(r===x?"selected":""),disabled:!c.length,title:`${h(x)}:00 \xB7 ${c.length} starts`,onClick:()=>a(x===r?-1:x),children:[n("span",{class:"tower",children:c.map(_=>n("i",{class:H(_.r)},_.j.id+_.t))}),n("small",{children:h(x)})]},x))})]}),n("div",{class:"todaycols",children:[n("div",{children:[n("div",{class:"row spread fheading",children:[n("h2",{children:r<0?"Agenda":h(r)+":00 \u2013 "+h(r)+":59"}),n("button",{class:"link",onClick:()=>r<0?d(!i):a(-1),children:r!==-1?"All hours":i?"Show completed":"Hide completed"})]}),p(g.filter(c=>Date.parse(c.t)<=t)),r<0&&n("div",{class:"now row",children:[N(t)," \xB7 Now"]}),p(g.filter(c=>Date.parse(c.t)>t)),!g.length&&n("p",{class:"hint",children:"Nothing else scheduled for today."}),n("p",{class:"hint keyline",children:["Latest and next starts for today in ",oe," time. This is not a full schedule."]})]}),n("div",{class:"freq",children:[n("h2",{children:"Frequent jobs"}),n("p",{class:"mini-note",children:"Grouped by job \xB7 last 6 attempts"}),u.map(c=>n("button",{title:c.name,onClick:()=>o(c),children:[n("div",{class:"grow trim",children:[c.name,n("small",{children:[re(c)," \xB7 next ",ae(c,t)]})]}),n("span",{class:"cells",children:f[c.id]?.slice(0,6).reverse().map(x=>n("i",{title:B(x),class:"cell "+H(x)},x.id))})]},c.id))]})]})]})})}var Ft=`* {
  box-sizing: border-box;
}
#app {
  --bg: #fff;
  --side: #f7f8fb;
  --ink: #202632;
  --mut: #637086;
  --dim: #7d899c;
  --line: #e1e6ef;
  --sel: #e6efff;
  --blue: #235fea;
  --green: #13805d;
  --mint: #d9f3e8;
  --red: #c43743;
  --rose: #ffe9eb;
  --gold: #a8660d;
  --sand: #fff0d8;
  --violet: #7251cd;
  --lilac: #f0ebff;
  --shadow: #19233723;
  --bar: #84c9af;
  --log: #1b2230;
  --soft: #eef1f6;
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font:
    13px/1.5 Inter,
    system-ui,
    sans-serif;
  letter-spacing: -0.014em;
  font-feature-settings: 'tnum';
  color-scheme: light;
}
#app.dark {
  --bg: #181c24;
  --side: #141820;
  --ink: #eef2fc;
  --mut: #a6b0c3;
  --dim: #92a0b5;
  --line: #313949;
  --sel: #203555;
  --blue: #88b3ff;
  --green: #6cdeae;
  --mint: #1d4239;
  --red: #ff919c;
  --rose: #482b35;
  --gold: #ffc271;
  --sand: #4b3925;
  --violet: #bea8ff;
  --lilac: #352d51;
  --soft: #272e3b;
  --bar: #438a72;
  --log: #0e1219;
  color-scheme: dark;
}
#app {
  height: 100%;
}
#app {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 390px;
}
button,
input,
select {
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
}
button,
select {
  cursor: pointer;
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 0;
  background: none;
  padding: 0;
  font-weight: 500;
  border-radius: 7px;
  transition: background 0.12s;
}
button:hover {
  background: var(--soft);
}
button:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 2px solid var(--blue);
  outline-offset: 1px;
}
svg {
  flex: none;
  width: 16px;
  height: 16px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
b,
strong {
  font-weight: 620;
}
h1,
h2,
h3,
p {
  margin: 0;
}
h1 {
  font-size: 23px;
  line-height: 1.26;
  letter-spacing: -0.04em;
  font-weight: 650;
}
h2 {
  font-size: 16px;
  letter-spacing: -0.028em;
  font-weight: 630;
}
h3 {
  font-size: 13px;
  font-weight: 610;
}
small,
.small {
  font-size: 12px;
  color: var(--mut);
}
.mut {
  color: var(--mut);
}
.row,
.start,
.wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}
.wrap {
  flex-wrap: wrap;
}
.start {
  align-items: flex-start;
}
.grow {
  flex: 1;
  min-width: 0;
}
.spread {
  justify-content: space-between;
}
.trim {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mono,
code,
pre {
  font:
    12.5px/1.65 ui-monospace,
    'SFMono-Regular',
    Consolas,
    monospace;
  letter-spacing: 0;
}
.ico,
.box,
select {
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 7px;
  background: var(--bg);
  font-size: 12px;
  font-weight: 540;
  white-space: nowrap;
}
.ico {
  width: 32px;
  padding: 0;
  border: none;
  background: none;
  color: var(--mut);
  flex: none;
}
.link {
  color: var(--blue);
  font-size: 12px;
  padding: 5px 6px;
}
.link:hover {
  background: var(--sel);
}
.link svg,
.box svg {
  width: 14px;
  height: 14px;
}
.box.on {
  background: var(--sel);
  color: var(--blue);
  border-color: transparent;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  line-height: 21px;
  font-weight: 570;
  padding: 0 7px;
  border-radius: 6px;
  white-space: nowrap;
}
.pill svg {
  width: 13px;
  height: 13px;
  stroke-width: 2.1;
}
.ok {
  color: var(--green);
  background: var(--mint);
}
.bad {
  color: var(--red);
  background: var(--rose);
}
.late {
  color: var(--gold);
  background: var(--sand);
}
.go {
  color: var(--blue);
  background: var(--sel);
}
.idle {
  color: var(--mut);
  background: var(--soft);
}
.agent {
  color: var(--violet);
  background: var(--lilac);
}
header {
  display: flex;
  align-items: center;
  gap: 16px;
  border-bottom: 1px solid var(--line);
  padding: 0 21px;
  min-height: 62px;
  flex: none;
}
.logo {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  background: var(--ink);
  color: var(--bg);
  border-radius: 7px;
}
.logo svg {
  stroke-width: 2.6;
  width: 18px;
  height: 18px;
}
.brand {
  font-weight: 670;
  font-size: 17px;
  letter-spacing: -0.04em;
  gap: 9px;
}
.brand i {
  width: 1px;
  height: 20px;
  background: var(--line);
  margin: 0 4px;
}
.seg {
  padding: 3px;
  background: var(--soft);
  border-radius: 9px;
  display: flex;
  gap: 2px;
}
.seg button {
  height: 30px;
  padding: 0 13px;
  color: var(--mut);
  font-size: 12.5px;
}
.seg button:hover {
  color: var(--ink);
}
.seg button.active {
  color: var(--ink);
  background: var(--bg);
  box-shadow:
    0 1px 3px var(--shadow),
    0 0 0 1px #8493ab16;
  font-weight: 600;
}
.clock {
  gap: 8px;
  color: var(--mut);
  font-size: 12px;
}
.clock svg {
  width: 14px;
}
.area {
  flex: 1;
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.split {
  display: flex;
  min-height: 0;
  flex: 1;
}
.rail {
  flex: 0 0 clamp(247px, 28vw, 320px);
  padding: 18px 12px;
  background: var(--side);
  border-right: 1px solid var(--line);
}
.search {
  display: flex;
  gap: 8px;
  align-items: center;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 0 10px;
  height: 34px;
  color: var(--dim);
  margin: 0 4px;
}
.search input {
  border: 0;
  outline: none;
  color: var(--ink);
  width: 100%;
  min-width: 0;
  background: transparent;
  font-size: 12.5px;
}
.search:focus-within {
  box-shadow: 0 0 0 1px var(--blue);
}
input::placeholder {
  color: var(--dim);
}
.search input {
  font-family: Inter, system-ui, sans-serif;
}
kbd {
  font: 12px Inter;
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 0 5px;
}
.group {
  margin: 20px 9px 5px;
  color: var(--mut);
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 590;
}
.count {
  padding: 0 5px;
  line-height: 17px;
  border-radius: 5px;
  font-size: 10.5px;
}
.entry {
  display: flex;
  text-align: left;
  align-items: flex-start;
  width: 100%;
  gap: 9px;
  padding: 10px 9px;
  border-radius: 8px;
  margin: 1px 0;
}
.entry.selected {
  background: var(--sel);
  color: var(--blue);
}
.entry .stamp {
  font-size: 11px;
  color: var(--mut);
  margin: 1px 0 0;
}
.entry .name {
  font-size: 13px;
  font-weight: 560;
}
.entry small {
  display: block;
  margin-top: 2px;
  font-weight: 420;
  font-size: 11.5px;
}
.sicon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  margin-top: 2px;
  flex: none;
}
.sicon svg {
  width: 12px;
  height: 12px;
  stroke-width: 2.5;
}
.sicon.bad {
  color: white;
  background: #dc4f5d;
}
.sicon.ok {
  color: #fff;
  background: #28a47c;
}
.sicon.go {
  background: #3a75fb;
  color: #fff;
}
.sicon.late {
  color: white;
  background: #d58a27;
}
.entry .sicon.idle {
  background: none;
}
.entry .sicon.idle svg {
  width: 15px;
  height: 15px;
  stroke-width: 1.7;
}
.empty {
  padding: 22px;
  color: var(--mut);
}
.detail {
  padding: 26px clamp(20px, 3.1vw, 46px) 35px;
  max-width: 1040px;
  margin: auto;
}
.titleline {
  gap: 13px;
}
.tile {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  flex: none;
}
.tile svg {
  width: 23px;
  height: 23px;
}
.subtitle {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--mut);
  font-size: 12px;
  margin-top: 4px;
  flex-wrap: wrap;
}
.subtitle span + span:before {
  content: '\xB7';
  margin-right: 7px;
  color: var(--dim);
}
.detail h1 {
  overflow-wrap: anywhere;
  font-size: clamp(18px, 2.2vw, 24px);
}
.tabs {
  display: flex;
  gap: 22px;
  border-bottom: 1px solid var(--line);
  margin: 18px 0 21px;
}
.tabs button {
  height: 38px;
  position: relative;
  color: var(--mut);
  border-radius: 0;
  font-size: 13px;
}
.tabs button.active {
  color: var(--blue);
}
.tabs button.active:after {
  content: '';
  height: 2px;
  background: var(--blue);
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
}
.tabs button:hover {
  color: var(--blue);
  background: none;
}
.history {
  margin-bottom: 20px;
}
.bars {
  display: flex;
  align-items: stretch;
  height: 76px;
  gap: clamp(2px, 0.55vw, 7px);
  margin: 12px 0 3px;
  background: repeating-linear-gradient(
    to top,
    var(--line) 0,
    var(--line) 1px,
    transparent 1px,
    transparent 33.33%
  );
}
.bars button {
  flex: 1;
  align-items: flex-end;
  position: relative;
  padding: 0 2px;
  border-radius: 4px;
  max-width: 62px;
}
.bars button:hover {
  background: var(--soft);
}
.bar {
  width: 100%;
  background: var(--bar);
  border-radius: 4px 4px 1px 1px;
  min-height: 4px;
  position: relative;
}
.bar.bad {
  background: #ed7982;
}
.bar.late {
  background: #edb25c;
}
.bar.go {
  background: #6598fe;
}
.bars button.picked .bar {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.bars button.picked:after {
  position: absolute;
  content: '';
  bottom: -10px;
  left: calc(50% - 3px);
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 50%;
}
.bars button:not(.picked) .bar {
  opacity: 0.82;
}
.bars button:hover .bar {
  opacity: 1;
}
.histfoot {
  margin-top: 10px;
  font-size: 11px;
  color: var(--mut);
}
.histhead small {
  font-size: 11.5px;
}
.runline {
  border-top: 1px solid var(--line);
  padding-top: 18px;
  margin: 2px 0 13px;
}
.console {
  border-radius: 10px;
  background: var(--log);
  color: #e2e9f4;
  overflow: hidden;
}
.console .top {
  padding: 0 15px;
  height: 39px;
  gap: 16px;
  border-bottom: 1px solid #ffffff16;
}
.console button {
  color: #abb7ce;
  border-radius: 4px;
  font-size: 12px;
  height: 100%;
  position: relative;
}
.console button:hover {
  color: #fff;
  background: none;
}
.console button.active {
  color: #fff;
}
.console button.active:after {
  content: '';
  position: absolute;
  bottom: 0;
  width: 100%;
  height: 2px;
  background: #83adff;
}
.console small {
  color: #abbad3;
  font: 11px monospace;
}
.console pre {
  padding: 15px 17px 19px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  min-height: 102px;
  margin: 0;
  line-height: 1.8;
}
.console pre.error {
  color: #ffb6bc;
}
.console pre.good {
  color: #9be0c4;
}
.compare {
  margin-top: 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  flex-wrap: wrap;
}
.response {
  border: 1px solid var(--line);
  padding: 15px 18px;
  border-radius: 10px;
  line-height: 1.7;
  white-space: pre-wrap;
  font-size: 13.5px;
}
.kv {
  display: grid;
  grid-template-columns: minmax(104px, 30%) 1fr;
  gap: 16px;
  border-bottom: 1px solid var(--line);
  padding: 14px 0;
  align-items: center;
}
.kv span {
  color: var(--mut);
}
.kv b {
  overflow-wrap: anywhere;
}
.sheet {
  position: fixed;
  inset: 0 0 0 auto;
  width: min(590px, 92%);
  z-index: 4;
  box-shadow: -8px 0 40px var(--shadow);
  background: var(--bg);
  overflow: auto;
}
.sheet .detail {
  padding: 20px 26px;
}
.shade {
  position: fixed;
  inset: 0;
  background: #1420344d;
  z-index: 3;
  border-radius: 0;
}
.shade:hover {
  background: #1420344d;
}
.sheetbar {
  padding: 10px 18px;
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--bg);
}
.back {
  display: none;
}
.shell {
  max-width: 1230px;
  margin: 0 auto;
  padding: 24px clamp(20px, 3vw, 44px) 30px;
}
.toolbar {
  margin-bottom: 19px;
}
.toolbar p {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--mut);
}
.toolbar .search {
  width: 190px;
}
.gridrow {
  display: grid;
  grid-template-columns: minmax(169px, 1.1fr) minmax(180px, 2.35fr) 85px 103px;
  gap: 20px;
  align-items: center;
  border-bottom: 1px solid var(--line);
  min-height: 41px;
  padding: 0 9px;
}
.gridrow:hover {
  background: var(--side);
}
.labels,
.labels:hover {
  background: var(--side);
  color: var(--mut);
  min-height: 34px;
  font-size: 11.5px;
  font-weight: 550;
  border-top: 1px solid var(--line);
  position: sticky;
  top: 0;
  z-index: 1;
}
.cells {
  display: flex;
  gap: 4px;
}
.cell {
  flex: 1;
  height: 23px;
  border-radius: 4px;
  min-width: 0;
}
.cell svg {
  width: 12px;
  height: 12px;
  stroke-width: 2.1;
}
.cell.ok svg {
  opacity: 0.55;
}
.cell.bad,
.cell.late,
.cell.go {
  background: #df5363;
  color: white;
}
.cell.go {
  background: #407bf5;
}
.cell.late {
  background: #e99e39;
}
.cell:hover {
  box-shadow: 0 0 0 2px var(--ink);
  background: var(--bg);
  color: var(--ink);
}
.gridrow > .jobname {
  justify-content: flex-start;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 560;
  height: 34px;
}
.jobname:hover {
  color: var(--blue);
  background: none;
}
.jobname svg {
  color: var(--dim);
  width: 15px;
}
.legend {
  padding: 15px 0;
  gap: 17px;
}
.legend .row {
  gap: 5px;
}
.legend i {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}
.gridrow .pill {
  justify-self: start;
}
.gridrow .pill svg {
  display: none;
}
.legend i.ok {
  background: var(--bar);
}
.legend i.bad {
  background: #df5363;
}
.legend i.go {
  background: #407bf5;
}
.legend i.late {
  background: #e99e39;
}
.last {
  font-size: 12px;
  color: var(--mut);
}
.datehead {
  margin: 0 0 18px;
}
.sky {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 18px 10px;
}
.hours {
  display: flex;
  align-items: stretch;
  padding: 5px 0 0;
  gap: 2px;
}
.hour {
  flex: 1;
  min-width: 0;
  flex-direction: column;
  justify-content: end;
  padding: 4px 0;
  gap: 3px;
  border-radius: 5px;
  position: relative;
}
.hour:disabled {
  cursor: default;
}
.hour:disabled:hover {
  background: none;
}
.hour .tower {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: end;
  gap: 3px;
  width: 78%;
  align-items: center;
  height: 65px;
  min-height: 65px;
}
.tower i {
  display: block;
  height: 14px;
  width: 100%;
  max-width: 38px;
  border-radius: 3px;
  background: var(--line);
}
.tower i.ok {
  background: var(--bar);
}
.tower i.bad {
  background: #e36571;
}
.tower i.late {
  background: #e5a140;
}
.tower i.go {
  background: #427df3;
}
.hour small {
  font-size: 10.5px;
}
.hour.current {
  background: var(--sel);
}
.hour.selected {
  outline: 1.5px solid var(--blue);
}
.hour.current small {
  color: var(--blue);
  font-weight: 700;
}
.todaycols {
  display: grid;
  grid-template-columns: 1.65fr 1fr;
  gap: clamp(20px, 4vw, 60px);
  margin-top: 21px;
}
.event {
  width: 100%;
  justify-content: start;
  gap: 13px;
  border-radius: 0;
  min-height: 44px;
  text-align: left;
  font-size: 12.5px;
}
.event time {
  width: 40px;
  color: var(--mut);
  font-size: 12px;
  font-weight: 490;
}
.track {
  display: flex;
  align-items: center;
  align-self: stretch;
  position: relative;
}
.track:before {
  content: '';
  position: absolute;
  height: 100%;
  left: 50%;
  border-left: 1px solid var(--line);
}
.track .sicon {
  z-index: 1;
  margin: 0;
  outline: 3px solid var(--bg);
}
.event .sicon.idle {
  background: var(--bg);
}
.event .grow {
  font-weight: 560;
}
.event .pill {
  font-size: 11px;
}
.event .pill svg {
  display: none;
}
.now {
  font-size: 11.5px;
  font-weight: 620;
  color: var(--blue);
  margin: 0;
  padding: 5px 0;
}
.now:after {
  content: '';
  height: 1px;
  background: var(--blue);
  opacity: 0.5;
  flex: 1;
}
.freq {
  border-left: 1px solid var(--line);
  padding-left: clamp(19px, 3vw, 42px);
}
.freq button {
  display: flex;
  justify-content: start;
  border-bottom: 1px solid var(--line);
  border-radius: 0;
  width: 100%;
  padding: 12px 0;
  text-align: left;
  gap: 10px;
}
.freq small {
  display: block;
  font-weight: 430;
  margin-top: 2px;
}
.freq .cells {
  width: 70px;
  gap: 3px;
}
.freq .cell {
  height: 17px;
  pointer-events: none;
}
.fheading {
  margin-bottom: 6px;
}
.mini {
  display: none;
}
.eyebrow {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.035em;
  text-transform: uppercase;
  color: var(--dim);
}
@media (max-width: 950px) {
  .wordmark,
  .brand i,
  .clock svg,
  .clock .zone {
    display: none;
  }
  .gridrow {
    gap: 12px;
    grid-template-columns: minmax(168px, 1.25fr) minmax(170px, 2.1fr) 79px 84px;
  }
  .gridrow .pill {
    font-size: 11px;
  }
  .rail {
    flex-basis: 232px;
  }
  .entry {
    gap: 7px;
    padding: 9px 6px;
  }
  .entry .name {
    font-size: 12px;
  }
  .entry small {
    font-size: 11px;
  }
  .detail {
    padding: 22px;
  }
  .titleline .tile {
    width: 37px;
    height: 37px;
  }
  .titleline {
    gap: 10px;
  }
  .seg button {
    padding: 0 10px;
  }
  .histhead .extra,
  .last .extra {
    display: none;
  }
  .shell {
    padding: 21px;
  }
  .todaycols {
    gap: 21px;
  }
  .freq {
    padding-left: 20px;
  }
  .freq .cells {
    width: 51px;
  }
  .cells {
    gap: 3px;
  }
  .toolbar .search {
    width: 150px;
  }
  .clock {
    font-size: 11.5px;
  }
  header {
    gap: 12px;
    padding: 0 15px;
  }
  .event {
    gap: 10px;
  }
}
@media (max-width: 740px) {
  .clock,
  .wide,
  .gridrow .last,
  .extra {
    display: none;
  }
  .gridrow {
    grid-template-columns: minmax(138px, 1.1fr) 2fr 76px;
    gap: 10px;
  }
  .gridrow > .jobname {
    font-size: 12px;
  }
  .detail {
    padding: 19px 16px;
  }
  .rail {
    flex-basis: 213px;
    padding: 15px 8px;
  }
  .entry .stamp {
    font-size: 10px;
  }
  .subtitle {
    gap: 4px;
    font-size: 11.5px;
  }
  .subtitle span + span:before {
    margin-right: 4px;
  }
  .titleline {
    gap: 8px;
  }
  .tile {
    width: 32px;
    height: 32px;
  }
  .todaycols {
    grid-template-columns: 1.5fr 1fr;
  }
  .freq .cells {
    display: none;
  }
  .gridrow .cell svg {
    width: 10px;
  }
  .toolbar .search {
    display: none;
  }
  .gridrow {
    padding: 0 4px;
  }
  .rail .entry .name {
    font-size: 11.5px;
  }
  .compare small {
    font-size: 11px;
  }
  .runline {
    gap: 6px;
  }
  .titleline .pill {
    font-size: 10.5px;
  }
  .mini {
    display: inline-flex;
  }
}
@media (max-width: 630px) {
  header {
    min-height: 54px;
    gap: 7px;
    padding: 0 10px;
  }
  .brand {
    font-size: 15px;
  }
  header .grow {
    display: none;
  }
  .brand .logo,
  .clock {
    display: none;
  }
  .seg button {
    padding: 0 9px;
    gap: 5px;
    font-size: 12px;
  }
  .seg button svg {
    width: 14px;
  }
  .seg {
    margin: auto;
  }
  .rail {
    flex-basis: 100%;
    border: 0;
    padding: 14px;
  }
  .rail .entry .name,
  .entry .name {
    font-size: 13px;
  }
  .entry {
    gap: 11px;
    padding: 11px 9px;
  }
  .entry small {
    font-size: 12px;
  }
  .entry .stamp {
    font-size: 11.5px;
  }
  .back {
    display: flex;
    margin: 0 0 14px -4px;
  }
  .mobilehide {
    display: none;
  }
  .detail {
    padding: 16px 17px 24px;
  }
  .detail h1 {
    font-size: 19px;
  }
  .titleline .tile {
    width: 34px;
    height: 34px;
  }
  .titleline .tile svg {
    width: 19px;
  }
  .sheet {
    width: 100%;
  }
  .sheet .detail {
    padding: 20px 16px;
  }
  .tabs {
    margin: 13px 0 17px;
    gap: 20px;
  }
  .shell {
    padding: 17px 13px;
  }
  .toolbar {
    gap: 10px;
    flex-wrap: wrap;
  }
  .toolbar h1,
  .datehead h1 {
    font-size: 21px;
  }
  .toolbar p {
    font-size: 12px;
  }
  .gridrow {
    grid-template-columns: minmax(128px, 1fr) 1.5fr;
    gap: 7px;
    min-height: 40px;
  }
  .gridrow .state,
  .gridrow .pill,
  .gridrow .jobname svg {
    display: none;
  }
  .cells {
    gap: 3px;
  }
  .gridrow .cell:nth-child(-n + 6) {
    display: none;
  }
  .gridrow .cell {
    height: 21px;
  }
  .gridrow .cell svg {
    width: 11px;
  }
  .legend {
    gap: 10px;
    font-size: 11px;
  }
  .todaycols {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .freq {
    border: 0;
    padding: 0;
  }
  .freq .cells {
    display: flex;
    width: 75px;
  }
  .event {
    min-height: 45px;
  }
  .sky {
    padding: 10px;
  }
  .sky .hour small {
    font-size: 9px;
  }
  .sky .hour:nth-child(even) small {
    visibility: hidden;
  }
  .datehead .zone {
    display: none;
  }
  .event .extra {
    display: inline;
  }
  .hours {
    gap: 1px;
  }
  .toolbar .search {
    display: flex;
    width: 143px;
    margin: 0;
  }
  .mobiletag {
    display: flex !important;
    padding: 0 13px 5px;
    font-size: 10.5px;
    justify-content: space-between;
    color: var(--mut);
    min-height: 21px;
    align-items: center;
    border-bottom: 1px solid var(--line);
  }
  header {
    border: 0;
  }
  .toolbar .grow {
    flex-basis: 100%;
  }
  .rail .group {
    margin-top: 16px;
  }
  .runline {
    padding-top: 13px;
  }
  .bars {
    height: 63px;
  }
  .history {
    margin-bottom: 15px;
  }
  .subtitle {
    font-size: 11px;
  }
  .compare {
    margin-top: 10px;
  }
  .histhead small {
    font-size: 11px;
  }
  .runline .small {
    font-size: 11px;
  }
  .titleline .pill {
    font-size: 11px;
  }
  .titleline .pill svg {
    display: none;
  }
  .tabs button {
    font-size: 12px;
  }
  .bars button {
    padding: 0 1px;
  }
  .toolbar select {
    margin-left: auto;
  }
}
@media (max-width: 390px) {
  .seg button svg,
  .titleline .tile {
    display: none;
  }
  .toolbar .search {
    width: 130px;
  }
  .gridrow .jobname {
    font-size: 11.5px;
  }
  .seg button {
    padding: 0 8px;
  }
  .gridrow .cells {
    gap: 2px;
  }
  .console pre {
    font-size: 11px;
  }
  .runline {
    font-size: 12px;
  }
  .event {
    gap: 7px;
  }
  .legend {
    gap: 6px;
  }
  .toolbar select {
    max-width: 130px;
  }
}
#app {
  min-height: 0;
  text-align: left;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
    env(safe-area-inset-left);
}
header {
  gap: 12px;
}
#app .right {
  display: flex;
  align-items: center;
  gap: 3px;
}
.back {
  display: none;
}
.entry {
  text-align: left;
}
.entry .stamp {
  font-size: 10.5px;
}
.group {
  line-height: 22px;
}
.group svg {
  width: 13px;
}
.group:disabled,
.hour:disabled {
  cursor: default;
}
.hint {
  font-size: 12px;
  color: var(--mut);
  padding: 13px 0;
}
.keyline {
  border-top: 1px solid var(--line);
  margin-top: 15px;
}
.warning {
  padding: 9px 12px;
  border-radius: 7px;
  color: var(--gold);
  background: var(--sand);
  overflow-wrap: anywhere;
}
.gridrow {
  grid-template-columns: minmax(185px, 1.1fr) minmax(180px, 2fr) 90px 96px;
  gap: 14px;
}
.gridrow .last {
  white-space: nowrap;
  font-size: 11.5px;
}
.cell.none {
  height: 23px;
  background: var(--soft);
  opacity: 0.7;
}
.gridrow > .jobname {
  text-align: left;
}
.jobname span {
  min-width: 0;
}
.gridrow .cell {
  min-width: 0;
}
.gridrow .cell:hover {
  z-index: 1;
}
.cell.none:hover {
  box-shadow: none;
}
.gridrow .pill {
  font-size: 11px;
}
.cell.idle {
  background: var(--line);
}
.cells .cell.idle svg {
  opacity: 0.9;
}
.legend .idle {
  background: var(--line);
}
.showmore {
  margin: 10px auto;
  display: flex;
}
.bars button {
  max-width: none;
}
.bars button.idle .bar {
  background: var(--dim);
}
.bars button {
  min-width: 0;
}
.bars .bar {
  max-width: 66px;
}
.output pre {
  max-height: clamp(170px, 33vh, 530px);
  overflow: auto;
  overscroll-behavior: contain;
  user-select: text;
}
.output .response {
  overflow-wrap: anywhere;
  user-select: text;
  max-height: 47vh;
  overflow: auto;
}
.console .top {
  gap: 12px;
  overflow: auto;
}
.console .top button {
  flex: none;
}
.console .top small {
  white-space: nowrap;
}
.kv {
  grid-template-columns: minmax(100px, 30%) minmax(0, 1fr);
}
.kv code {
  overflow-wrap: anywhere;
}
.subtitle {
  overflow-wrap: anywhere;
}
.runline .small {
  gap: 6px;
}
.runline {
  margin-top: 10px;
}
.sheetbar {
  top: 0;
}
.sheet .detail {
  padding-bottom: 40px;
}
.detail .titleline h1 {
  line-height: 1.3;
}
.wrap.comp {
  margin: 12px 0 8px;
}
.history {
  margin-bottom: 8px;
}
.history .hint {
  padding-bottom: 0;
}
.histfoot button {
  padding: 3px 6px;
}
.histfoot {
  gap: 4px;
}
.histfoot button:disabled {
  color: var(--dim);
  opacity: 0.55;
  cursor: default;
}
.histfoot .range {
  text-align: center;
}
.eyebrow {
  font-size: 10px;
}
.break {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.runmeta {
  margin-top: 12px;
}
.clock {
  white-space: nowrap;
}
.mini-note {
  font-size: 11.5px;
  color: var(--mut);
  margin-top: 4px;
}
.freq button {
  min-width: 0;
}
.todaycols {
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
}
.todaycols > div {
  min-width: 0;
}
.tower i {
  min-height: 2px;
  max-height: 14px;
  flex-shrink: 1;
}
.hour .tower {
  flex: none;
}
.event {
  min-width: 0;
}
.event .grow {
  overflow: hidden;
}
.todaycols .event svg {
  width: 14px;
}
.segmentCount {
  font-weight: 500;
}
.chatError {
  margin-top: 8px;
}
.runline h2 {
  font-size: 15px;
}
.heading {
  font-weight: 600;
}
.compare {
  margin-bottom: 6px;
}
.muted {
  opacity: 0.7;
}
.rail .group:hover {
  color: var(--ink);
}
.hidden {
  display: none !important;
}
.histhead {
  flex-wrap: wrap;
  gap: 3px;
}
.histhead small {
  min-height: 17px;
}
.stat {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 25px;
  color: var(--mut);
}
.tabs {
  margin-bottom: 16px;
}
.now:before {
  content: none;
}
.empty {
  overflow-wrap: anywhere;
}
.sheet .titleline h1 {
  font-size: 20px;
}
.toolbar select {
  max-width: 170px;
}
.fheading {
  flex-wrap: wrap;
}
.gridrow .cells {
  min-width: 0;
}
.gridrow .cell:nth-child(-n + 6) {
  display: flex;
}
.gridrow span.cell.none:nth-child(-n + 6) {
  display: block;
}
@media (max-width: 930px) {
  .gridrow {
    grid-template-columns: minmax(160px, 1fr) minmax(165px, 1.6fr) 78px 78px;
    gap: 9px;
  }
  .gridrow .last {
    font-size: 11px;
  }
  .gridrow .pill {
    padding: 0 5px;
  }
  .rail {
    flex-basis: 237px;
  }
  .sheet .titleline h1 {
    font-size: 19px;
  }
  .console .top {
    gap: 9px;
  }
  .clock .zone {
    display: none;
  }
  .toolbar .search {
    width: 155px;
  }
  .seg button {
    padding: 0 9px;
  }
  .todaycols {
    gap: 17px;
  }
}
@media (max-width: 740px) {
  .gridrow {
    grid-template-columns: minmax(142px, 1.1fr) minmax(150px, 1.9fr) 77px;
  }
  .rail {
    flex-basis: 215px;
  }
  .toolbar {
    flex-wrap: wrap;
  }
  .toolbar .search {
    display: flex;
  }
  .toolbar .grow {
    flex-basis: 100%;
  }
  .todaycols {
    display: flex;
    flex-direction: column;
  }
  .freq {
    border: none;
    padding: 0;
  }
  .freq .cells {
    display: flex;
  }
  .clock {
    display: none;
  }
  .sheet {
    width: 100%;
  }
}
@media (max-width: 630px) {
  header {
    gap: 3px;
    justify-content: space-between;
    padding: 0 8px;
  }
  .rail {
    flex-basis: 100%;
  }
  .back {
    display: flex;
  }
  .seg button {
    padding: 0 8px;
  }
  .seg button svg {
    display: none;
  }
  .right .ico {
    width: 29px;
  }
  .gridrow {
    grid-template-columns: minmax(134px, 1.1fr) minmax(118px, 1.25fr);
  }
  .entry .stamp {
    font-size: 11.5px;
  }
  .gridrow .cell {
    height: 24px;
  }
  .gridrow .cells {
    gap: 3px;
  }
  .gridrow .cell:nth-child(-n + 6) {
    display: flex;
  }
  .toolbar .search {
    width: 46%;
  }
  .toolbar select {
    max-width: 48%;
  }
  .sheet .detail {
    padding: 18px 15px;
  }
  .bars button {
    padding: 0 2px;
  }
  .entry .name,
  .entry small {
    font-size: 13px;
  }
  .entry small {
    font-size: 11.5px;
  }
  .runline {
    gap: 6px;
  }
  .runline h2 {
    font-size: 14px;
  }
  .compare {
    margin-bottom: 9px;
  }
  .histfoot {
    font-size: 11px;
  }
  .tabs {
    margin-top: 11px;
  }
  .hour small {
    font-size: 9px;
  }
  .subtitle {
    line-height: 1.6;
  }
  .titleline .tile {
    display: none;
  }
  .legend {
    gap: 8px;
  }
  .brand {
    margin-right: 3px;
  }
  .rail input,
  .toolbar input {
    font-size: 16px;
  }
  .seg {
    margin: 0;
  }
  .event {
    gap: 8px;
  }
  .sheetbar {
    padding: 7px 12px;
  }
  .freq .cells {
    display: flex;
  }
  .event .pill {
    padding: 0 5px;
  }
  .search kbd {
    display: none;
  }
}
@media (max-width: 385px) {
  .seg button {
    padding: 0 6px;
    font-size: 11.5px;
    gap: 3px;
  }
  .brand {
    font-size: 14px;
  }
  .right .ico {
    width: 26px;
  }
  .gridrow {
    grid-template-columns: 1fr 1fr;
  }
  .gridrow > .jobname {
    font-size: 11px;
  }
  .right .theme {
    display: none;
  }
  .console .top {
    padding: 0 10px;
  }
  .gridrow .cell svg {
    width: 10px;
  }
  .gridrow .cells {
    gap: 2px;
  }
  .gridrow .cell.none {
    min-width: 0;
  }
  .runline h2 {
    font-size: 13px;
  }
}
.controls {
  margin-top: 16px;
}
.controls button:disabled {
  cursor: default;
  opacity: 0.6;
}
.controls .decision {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--side);
  padding: 13px 15px;
  overflow-wrap: anywhere;
}
.controls .decision p {
  margin: 4px 0 10px;
  color: var(--mut);
}
.controls .decision .apply {
  background: var(--ink);
  color: var(--bg);
  border: 0;
}
.controls .decision .apply:hover {
  opacity: 0.88;
}
.controls .action-result {
  color: var(--green);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.controls + .tabs {
  margin-top: 7px;
}
@media (max-width: 630px) {
  .controls .box {
    min-height: 38px;
  }
}
.definition h3 {
  margin: 16px 0 8px;
  overflow-wrap: anywhere;
}
.definition pre,
.definition ol {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
  max-height: 44vh;
  overflow: auto;
  margin: 6px 0 14px;
  background: var(--side);
  border: 1px solid var(--line);
  padding: 12px;
  border-radius: 9px;
}
.definition ol {
  padding: 10px 14px 10px 38px;
}
.definition li {
  padding: 3px 0;
}
.definition li::marker {
  color: var(--dim);
}
@media (max-width: 410px) {
  .detail .tabs {
    gap: 13px;
  }
  .detail .tabs button {
    gap: 4px;
  }
  .detail .tabs svg {
    width: 13px;
  }
}
`;function hn({ui:e,win:t,root:o,close:r,requested:a}){let[i,d]=b(matchMedia("(prefers-color-scheme:dark)").matches),[s,u]=b(0),[f,l]=b(""),[g,h]=b(null),[p,c]=b({}),[x,_]=b(0),[z,m]=b(null),[C,k]=b(!1),L=qe(!1),J=qe(a),ee=Pt(),{jobs:E,now:V,snap:W,failed:O}=p,R=s!==0&&g&&E?.find(v=>v.id===g.id);function S(){h(null)}function te(){L.current||(m(null),_(v=>v+1))}async function Wt(v,M){if(!L.current){L.current=!0,k(!0);try{let U=await Mt(e.jobs,v,M);m({id:v.id,text:M==="runNow"?"Queued \xB7 "+U.runId:M==="pause"?"Schedule paused":"Schedule resumed"}),Re(v,U.runId?{id:U.runId}:void 0,M!=="runNow"),_(ne=>ne+1)}catch(U){let ne={403:"Control is not permitted.",404:"Job not found. Refresh the catalogue.",409:"Job changed, is busy or cannot perform this action.",501:"This scheduler does not support job controls."}[U?.status]??"Action not confirmed. Check history before retrying.";m({id:v.id,error:!0,text:ne})}finally{L.current=!1,k(!1)}}}function Te(v){l(v),S()}function Re(v,M,U=!1){h({id:v.id,run:M?.id,schedule:U})}$(()=>{let v=!1,M=At(e.jobs);return c({}),Tt(e.jobs,()=>v).then(U=>{if(!v){if(J.current){let ne=U.find(Ye=>Ye.id===J.current||Ye.name===J.current);ne?Re(ne):l(J.current),J.current=null}c({jobs:U,now:Date.now(),snap:M})}},()=>{v||c({failed:!0})}),()=>{v=!0,M.stop()}},[x]),$(()=>{let v=M=>{(R||ee&&g)&&(M.preventDefault(),S())};return t.addEventListener("cancel",v),()=>t.removeEventListener("cancel",v)},[R,ee,g]),$(()=>{R&&o.querySelector(".sheetbar button")?.focus()},[R]);function Ut(v){if(v.stopPropagation(),v.target.tagName==="INPUT"){v.key==="Escape"&&f&&(v.preventDefault(),Te(""));return}if(v.key==="/"&&!R&&!v.metaKey&&!v.ctrlKey){let M=o.querySelector("input");M?.offsetWidth&&(v.preventDefault(),M.focus())}}let Ot={command:Wt,busy:C,notice:z,ui:e,now:V,snap:W,small:ee,close:r,refresh:te,pick:Re,q:f,setQ:Te};return n(Je.Provider,{value:Ot,children:n("div",{id:"app",class:i?"dark":"",onKeyDown:Ut,children:[n("div",{class:"hostview",inert:R?!0:void 0,style:{display:"flex",flexDirection:"column",minHeight:0,flex:1},children:[n("header",{children:[n("div",{class:"brand row",children:[n("span",{class:"logo",children:n(y,{k:"terminal"})}),n("span",{class:"wordmark",children:"term-llm"}),n("i",{}),"Jobs"]}),n("nav",{class:"seg",children:["Inbox","Run grid","Today"].map((v,M)=>n("button",{"aria-pressed":s===M,class:s===M?"active":"",onClick:()=>{u(M),Te("")},children:[n(y,{k:["inbox","grid","calendar"][M]}),v]},M))}),n("div",{class:"grow"}),n("span",{class:"row clock",children:V&&n(A,{children:["As of ",N(V)," ",n("span",{class:"zone",children:oe})]})}),n("div",{class:"right",children:[n("button",{class:"ico",disabled:C,title:"Refresh jobs","aria-label":"Refresh jobs",onClick:te,children:n(y,{k:"refresh"})}),n("button",{class:"ico theme",title:"Toggle theme","aria-label":"Toggle theme",onClick:()=>d(!i),children:n(y,{k:i?"sun":"moon"})}),n("button",{class:"ico exit",title:"Back to chat","aria-label":"Back to chat",onClick:r,children:n(y,{k:"bad"})})]})]}),n("div",{style:{display:"none"},class:"mobiletag",children:[n("span",{children:E?.some(v=>v.canControl)?"Jobs":"Read-only"}),n("span",{children:V&&`As of ${N(V)} ${oe}`})]}),O?n("div",{class:"stat",children:["Cannot read jobs. Check owner access and the scheduler connection. For a separate scheduler, set --jobs-server on Web.",n("button",{class:"box",onClick:te,children:"Retry"})]}):E?E.length?s===0?n(Lt,{jobs:E,selection:g,back:S}):s===1?n(Ht,{jobs:E}):n(qt,{jobs:E}):n("div",{class:"stat",children:"No jobs configured."}):n("div",{class:"stat",children:"Loading jobs\u2026"})]}),R&&n(A,{children:[n("button",{class:"shade",tabIndex:-1,"aria-label":"Dismiss",onClick:S}),n("aside",{class:"sheet",role:"dialog","aria-label":"Job details",children:[n("div",{class:"sheetbar row spread",children:[n("button",{class:"link",onClick:S,children:[n(y,{k:"prev"}),s===1?"Run history":"Today"]}),n("button",{class:"ico","aria-label":"Close details",onClick:S,children:n(y,{k:"bad"})})]}),n(Me,{job:R,selection:g},R.id)]})]})]})})}function ro(e){let t=document.createElement("dialog");t.id="termJobsWindow",t.setAttribute("aria-label","Jobs");let o=document.createElement("div");t.append(o),e.mount.append(t);let r=o.attachShadow({mode:"open"}),a=document.createElement("style");a.textContent=Ft;let i=document.createElement("div");i.style.height="100%",r.append(a,i);let d=()=>t.close();return t.addEventListener("close",()=>{t.open||Le(null,i)}),s=>{t.open||(Le(n(hn,{ui:e,win:t,close:d,requested:s,root:r}),i),t.showModal())}}export{ro as create};
