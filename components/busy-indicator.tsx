'use client';
import {HeartLoader} from './heart-loader';
export function BusyIndicator({label='Loading...'}:{label?:string}){
 return <span className="busy-indicator"><HeartLoader label="Loading..."/></span>;
}
