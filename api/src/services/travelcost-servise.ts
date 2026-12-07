import TravelCost, { ITravelCosts } from "../models/TravelCost";

export interface CalculationInfo {
  title: string;
  total: number;
}

class TravelCostServise {
  getCalculationById = async (
    id: string,
    userId: string
  ): Promise<ITravelCosts | null | undefined> => {
    try {
      const calculation = await TravelCost.findOne({
        _id: id,
        user_id: userId,
      });
      return calculation;
    } catch (error: any) {
      throw error;
    }
  };

  getListCalculation = async (userId: string): Promise<
    CalculationInfo[] | null | undefined
  > => {
    try {
      const calculations = await TravelCost.find({ user_id: userId });

      const dataForCalculationList = calculations
        .map((item: ITravelCosts) => {
          const desiredProperties = ["title", "total"];
          const needProps: Partial<CalculationInfo> = {};

          for (const key of desiredProperties) {
            if (item.hasOwnProperty(key))
              needProps[key as keyof CalculationInfo] = item.get(key);
          }

          return needProps;
        })
        .filter(
          (item): item is CalculationInfo => !!item.title && !!item.total
        );

      return dataForCalculationList;
    } catch (error: any) {
      throw error;
    }
  };

  createTravelCost = async (
    data: ITravelCosts,
    userId: string
  ): Promise<CalculationInfo[] | null | undefined> => {
    try {
      const travelcost = new TravelCost({ ...data, user_id: userId });
      await travelcost.save();
      const allcalculations = await this.getListCalculation(userId);
      return allcalculations;
    } catch (error: any) {
      throw error;
    }
  };

  deleteCalculationById = async (
    id: string,
    userId: string
  ): Promise<CalculationInfo[] | null | undefined> => {
    try {
      await TravelCost.findOneAndDelete({ _id: id, user_id: userId });
      const allcalculations = await this.getListCalculation(userId);
      return allcalculations;
    } catch (error: any) {
      throw error;
    }
  };
}

export default new TravelCostServise();
