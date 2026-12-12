"use client";
import {Children,cloneElement,isValidElement,type ReactNode,type ReactElement} from 'react';
import {useSiteLanguage} from './site-language';

function translateNode(node:ReactNode,translate:(text:string)=>string):ReactNode {
  if(typeof node==='string')return translate(node);
  if(Array.isArray(node))return Children.map(node,child=>translateNode(child,translate));
  if(!isValidElement(node))return node;
  const element=node as ReactElement<Record<string,unknown>>;
  // Leave native language names and quoted proper names as authored.
  if(element.props['data-localize']==='off')return node;
  const props:Record<string,unknown>={};
  for(const attr of ['title','placeholder','aria-label','aria-description','alt'])if(typeof element.props[attr]==='string')props[attr]=translate(element.props[attr] as string);
  if(element.props.children!==undefined)props.children=translateNode(element.props.children as ReactNode,translate);
  return cloneElement(element,props);
}
export function Localized({children}:{children:ReactNode}){
  const {translate}=useSiteLanguage();
  return translateNode(children,translate);
}
