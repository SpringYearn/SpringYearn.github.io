"use client";
import {cloneElement,isValidElement,type ReactNode,type ReactElement} from 'react';
import {useSiteLanguage} from './site-language';

function translateNode(node:ReactNode,translate:(text:string)=>string):ReactNode {
  if(typeof node==='string')return translate(node);
  if(Array.isArray(node)){
    // Preserve child keys, array boundaries and unchanged subtrees. Children.map
    // clones every keyed element even when no translation was needed.
    let copy:ReactNode[] | undefined;
    for(let i=0;i<node.length;i++){
      const next=translateNode(node[i],translate);
      if(next!==node[i]){
        copy ??= node.slice() as ReactNode[];
        copy[i]=next;
      }
    }
    return copy??node;
  }
  if(!isValidElement(node))return node;
  const element=node as ReactElement<Record<string,unknown>>;
  // Leave native language names and quoted proper names as authored.
  if(element.props['data-localize']==='off')return node;
  const props:Record<string,unknown>={};
  for(const attr of ['title','placeholder','aria-label','aria-description','alt']){
    const value=element.props[attr];
    if(typeof value!=='string')continue;
    const translated=translate(value);
    if(translated!==value)props[attr]=translated;
  }
  const children=element.props.children as ReactNode;
  if(children!==undefined){
    const result=translateNode(children,translate);
    if(result!==children)props.children=result;
  }
  return Object.keys(props).length ? cloneElement(element,props) : element;
}
export function Localized({children}:{children:ReactNode}){
  const {translate}=useSiteLanguage();
  return translateNode(children,translate);
}
